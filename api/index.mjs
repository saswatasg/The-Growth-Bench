import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { createClient } from '@supabase/supabase-js';
import { QUESTION_BANK, scoreAnswers } from './scoring-map.js';

const SITE_ORIGIN = 'https://www.thegrowthbench.com';

// Supabase client (server-side, uses service_role key for full access)
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';
const supabase = SUPABASE_URL && SUPABASE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_KEY)
  : null;

// Activity logging helper
async function logActivity(adminId, action, resourceType, resourceId, details, ip) {
  if (!supabase) return;
  try {
    await supabase.from('admin_activity_log').insert({
      admin_id: adminId,
      action,
      resource_type: resourceType,
      resource_id: resourceId,
      details,
      ip_address: ip,
    });
  } catch (e) { /* best effort */ }
}

// Razorpay config — keys from environment variables
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID;
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;
const RAZORPAY_CONFIGURED = Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET);

// Pricing constants (must match src/lib/training.js)
const BASE_PRICE_PAISE = 349900; // ₹3,499
const MAX_SELF_SERVE_SEATS = 8;
const DISCOUNT_CODES = [
  { code: 'CLAUDE500', type: 'flat', value: 50000 }, // ₹500 off per person
];

// Pre-compute bcrypt hash at startup (avoids re-hashing per login)
const ADMIN_PASSWORD_HASH = bcrypt.hashSync(process.env.ADMIN_PASSWORD || '', 10);

function deriveAmount(seatCount, discountCode) {
  const subtotal = BASE_PRICE_PAISE * seatCount;
  const dc = discountCode?.trim().toUpperCase();
  if (dc) {
    const found = DISCOUNT_CODES.find(d => d.code === dc);
    if (found) {
      const discount = found.type === 'flat'
        ? found.value * seatCount
        : Math.round(subtotal * found.value / 100);
      return subtotal - discount;
    }
  }
  return subtotal;
}

// Fail closed: no committed fallbacks. Set JWT_SECRET + ADMIN_PASSWORD
// as environment variables (see .env.example). Without them the admin
// API answers 503 instead of accepting a known password.
const JWT_SECRET = process.env.JWT_SECRET;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const AUTH_CONFIGURED = Boolean(JWT_SECRET && ADMIN_PASSWORD);
if (!AUTH_CONFIGURED) {
  console.error('Missing JWT_SECRET or ADMIN_PASSWORD env vars — admin API disabled.');
}
const DATA_DIR = '/tmp/data';
const POSTS_FILE = join(DATA_DIR, 'posts.json');
const CTAS_FILE = join(DATA_DIR, 'ctas.json');

if (!existsSync(DATA_DIR)) {
  mkdirSync(DATA_DIR, { recursive: true });
}

const readJSON = (file, fallback) => {
  try {
    if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf-8'));
  } catch (e) { /* file missing or corrupt — use fallback */ }
  return fallback;
};

const writeJSON = (file, data) => {
  try { writeFileSync(file, JSON.stringify(data, null, 2)); } catch (e) { /* best effort */ }
};

// ── Rate limiting ──────────────────────────────────────────────
// Per-IP rate limiters (in-memory, per serverless instance).
const rateLimits = new Map();
function checkRateLimit(ip, maxRequests, windowMs) {
  const now = Date.now();
  const rec = rateLimits.get(ip);
  if (!rec || now > rec.reset) {
    rateLimits.set(ip, { count: 1, reset: now + windowMs });
    return true;
  }
  rec.count += 1;
  return rec.count <= maxRequests;
}
function loginAllowed(ip) { return checkRateLimit(`login:${ip}`, 10, 15 * 60 * 1000); }
function orderAllowed(ip) { return checkRateLimit(`order:${ip}`, 10, 60 * 1000); }
function verifyAllowed(ip) { return checkRateLimit(`verify:${ip}`, 10, 60 * 1000); }
function adminAllowed(ip) { return checkRateLimit(`admin:${ip}`, 120, 60 * 1000); }
function publicReadAllowed(ip) { return checkRateLimit(`public:${ip}`, 240, 60 * 1000); }

// ── Idempotency (order creation dedup) ─────────────────────────
const recentOrders = new Map();
function isDuplicateOrder(key) {
  const now = Date.now();
  const rec = recentOrders.get(key);
  if (rec && now - rec < 30000) return true; // 30s dedup window
  recentOrders.set(key, now);
  return false;
}

// ── Body parsing with size limit ───────────────────────────────
const MAX_BODY_SIZE = 100 * 1024; // 100KB
function parseBody(req) {
  return new Promise((resolve) => {
    let body = '';
    let tooLarge = false;
    req.on('data', chunk => {
      body += chunk;
      if (body.length > MAX_BODY_SIZE) {
        tooLarge = true;
        req.destroy();
      }
    });
    req.on('end', () => {
      if (tooLarge) return resolve({ __error: 'Payload too large' });
      try { resolve(JSON.parse(body)); } catch { resolve({}); }
    });
  });
}

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

export default async function handler(req, res) {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const path = url.pathname;
  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || 'unknown';

  // ── CORS — locked to site origin ────────────────────────────
  const origin = req.headers.origin;
  const allowedOrigin = origin === SITE_ORIGIN ? SITE_ORIGIN : SITE_ORIGIN;
  res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-CSRF-Token');
  res.setHeader('Access-Control-Max-Age', '86400');
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // API routes
  if (path.startsWith('/api/')) {
    const apiPath = path.replace(/^\/api/, '') || '/';

    // ── Public routes (no auth required) ───────────────────────────

    // Public: Razorpay config (key_id only — safe to expose)
    if (apiPath === '/razorpay/config' && req.method === 'GET') {
      return json(res, 200, { keyId: RAZORPAY_KEY_ID || '' });
    }

    // Public: Create Razorpay order
    if (apiPath === '/razorpay/order' && req.method === 'POST') {
      if (!RAZORPAY_CONFIGURED) return json(res, 503, { error: 'Payment not configured' });
      if (!orderAllowed(ip)) return json(res, 429, { error: 'Too many requests. Try again in a minute.' });

      const body = await parseBody(req);
      if (body.__error) return json(res, 413, { error: body.__error });
      const { seatCount, discountCode } = body;

      if (!seatCount || seatCount < 1 || seatCount > MAX_SELF_SERVE_SEATS) {
        return json(res, 400, { error: 'Invalid seat count (1-8)' });
      }

      // Idempotency: dedup same request within 30s
      const idempotencyKey = `${ip}:${seatCount}:${discountCode || 'none'}`;
      if (isDuplicateOrder(idempotencyKey)) {
        return json(res, 409, { error: 'Duplicate request — please wait a moment' });
      }

      const amount = deriveAmount(seatCount, discountCode);

      try {
        const { default: Razorpay } = await import('razorpay');
        const razorpay = new Razorpay({
          key_id: RAZORPAY_KEY_ID,
          key_secret: RAZORPAY_KEY_SECRET,
        });

        const order = await razorpay.orders.create({
          amount,
          currency: 'INR',
          receipt: `TGB-${Date.now()}`,
          notes: {
            seatCount: String(seatCount),
            discountCode: discountCode || 'none',
          },
        });

        return json(res, 200, {
          orderId: order.id,
          amount: order.amount,
          currency: order.currency,
        });
      } catch (err) {
        console.error('Razorpay order creation failed:', err);
        return json(res, 500, { error: 'Failed to create order' });
      }
    }

    // Public: Verify Razorpay payment (timing-safe HMAC comparison)
    if (apiPath === '/razorpay/verify' && req.method === 'POST') {
      if (!RAZORPAY_CONFIGURED) return json(res, 503, { error: 'Payment not configured' });
      if (!verifyAllowed(ip)) return json(res, 429, { error: 'Too many requests. Try again in a minute.' });

      const body = await parseBody(req);
      if (body.__error) return json(res, 413, { error: body.__error });
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return json(res, 400, { error: 'Missing payment verification fields' });
      }

      const generated = crypto
        .createHmac('sha256', RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

      // Timing-safe comparison to prevent timing attacks
      const sigBuf = Buffer.from(razorpay_signature, 'hex');
      const genBuf = Buffer.from(generated, 'hex');
      if (sigBuf.length !== genBuf.length || !crypto.timingSafeEqual(sigBuf, genBuf)) {
        return json(res, 400, { verified: false, error: 'Invalid signature' });
      }

      return json(res, 200, { verified: true, paymentId: razorpay_payment_id });
    }

    // Public: verify certificate
    if (apiPath.startsWith('/training/verify/') && req.method === 'GET') {
      const certId = apiPath.split('/training/verify/')[1];
      if (!certId) return json(res, 400, { error: 'Certificate ID required' });
      return json(res, 200, { message: 'Use client-side Supabase query', certId });
    }

    // Public: validate discount code (returns only valid/discountAmount, not full structure)
    if (apiPath === '/training/discount/validate' && req.method === 'POST') {
      const body = await parseBody(req);
      if (body.__error) return json(res, 413, { error: body.__error });
      const found = DISCOUNT_CODES.find(d => d.code === body.code?.toUpperCase());
      if (!found) return json(res, 404, { valid: false, error: 'Invalid code' });
      if (found.expiresAt && new Date(found.expiresAt) < new Date()) {
        return json(res, 400, { valid: false, error: 'Code expired' });
      }
      const discountAmount = found.type === 'flat' ? found.value : null;
      return json(res, 200, { valid: true, discountAmount });
    }

    // Public: server-side assessment scoring
    if (apiPath === '/training/assess/score' && req.method === 'POST') {
      const body = await parseBody(req);
      if (body.__error) return json(res, 413, { error: body.__error });
      const { questionIds, answers } = body;

      if (!Array.isArray(questionIds) || !answers || typeof answers !== 'object') {
        return json(res, 400, { error: 'Invalid scoring request' });
      }

      return json(res, 200, scoreAnswers(QUESTION_BANK, questionIds, answers));
    }

    // ── Admin routes (auth required) ───────────────────────────────
    if (!AUTH_CONFIGURED) return json(res, 503, { error: 'Admin API not configured' });

    function getUser() {
      const header = req.headers.authorization;
      if (!header || !header.startsWith('Bearer ')) return null;
      try { return jwt.verify(header.split(' ')[1], JWT_SECRET); } catch { return null; }
    }

    try {
      if (apiPath === '/login' && req.method === 'POST') {
        if (!loginAllowed(ip)) return json(res, 429, { error: 'Too many attempts. Try again in 15 minutes.' });
        const body = await parseBody(req);
        if (body.__error) return json(res, 413, { error: body.__error });
        if (!body.password) return json(res, 400, { error: 'Password required' });

        const match = await bcrypt.compare(body.password, ADMIN_PASSWORD_HASH);
        if (!match) return json(res, 401, { error: 'Invalid password' });
        const token = jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '8h' });
        return json(res, 200, { token });
      }

      if (apiPath === '/posts') {
        const user = getUser();
        if (!user) return json(res, 401, { error: 'Unauthorized' });
        if (req.method === 'GET') return json(res, 200, readJSON(POSTS_FILE, []));
        if (req.method === 'PUT') {
          const body = await parseBody(req);
          if (body.__error) return json(res, 413, { error: body.__error });
          if (!Array.isArray(body)) return json(res, 400, { error: 'Expected array' });
          writeJSON(POSTS_FILE, body);
          return json(res, 200, { success: true });
        }
      }

      if (apiPath === '/ctas') {
        const user = getUser();
        if (!user) return json(res, 401, { error: 'Unauthorized' });
        if (req.method === 'GET') return json(res, 200, readJSON(CTAS_FILE, {}));
        if (req.method === 'PUT') {
          const body = await parseBody(req);
          if (body.__error) return json(res, 413, { error: body.__error });
          writeJSON(CTAS_FILE, body);
          return json(res, 200, { success: true });
        }
      }

      // Admin: certificate operations (require auth)
      if (apiPath.startsWith('/training/certificates')) {
        const user = getUser();
        if (!user) return json(res, 401, { error: 'Unauthorized' });
        return json(res, 200, { message: 'Use client-side Supabase for certificate operations' });
      }

      // ── New Admin Routes (Supabase-backed) ──────────────────────

      // Admin: content CRUD
      if (apiPath === '/content' || apiPath.startsWith('/content/')) {
        const user = getUser();
        if (!user) return json(res, 401, { error: 'Unauthorized' });
        if (!adminAllowed(ip)) return json(res, 429, { error: 'Too many requests.' });
        if (!supabase) return json(res, 503, { error: 'Supabase not configured' });

        // GET /api/content — list content
        if (apiPath === '/content' && req.method === 'GET') {
          const type = url.searchParams.get('type');
          const status = url.searchParams.get('status');
          const limit = parseInt(url.searchParams.get('limit') || '50');
          const offset = parseInt(url.searchParams.get('offset') || '0');
          let query = supabase.from('site_content').select('*', { count: 'exact' }).order('updated_at', { ascending: false }).range(offset, offset + limit - 1);
          if (type) query = query.eq('content_type', type);
          if (status) query = query.eq('status', status);
          const { data, error, count } = await query;
          if (error) return json(res, 500, { error: error.message });
          return json(res, 200, { data, count });
        }

        // POST /api/content — create
        if (apiPath === '/content' && req.method === 'POST') {
          const body = await parseBody(req);
          if (body.__error) return json(res, 413, { error: body.__error });
          const { data, error } = await supabase.from('site_content').insert({ ...body, updated_at: new Date().toISOString() }).select().single();
          if (error) return json(res, 500, { error: error.message });
          await logActivity('admin', `${body.content_type || 'content'}.create`, body.content_type, data.id, { title: body.title }, ip);
          return json(res, 200, data);
        }

        // Content by ID operations
        const idMatch = apiPath.match(/^\/content\/([a-f0-9-]+)(\/(publish))?$/);
        if (idMatch) {
          const contentId = idMatch[1];
          const isPublish = !!idMatch[3];

          // PUT /api/content/:id/publish
          if (isPublish && req.method === 'PUT') {
            const { data, error } = await supabase.from('site_content').update({ status: 'published', published_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('id', contentId).select().single();
            if (error) return json(res, 500, { error: error.message });
            await logActivity('admin', `${data.content_type}.publish`, data.content_type, contentId, { title: data.title }, ip);
            return json(res, 200, data);
          }

          // GET /api/content/:id
          if (req.method === 'GET') {
            const { data, error } = await supabase.from('site_content').select('*').eq('id', contentId).single();
            if (error) return json(res, 404, { error: 'Not found' });
            return json(res, 200, data);
          }

          // PUT /api/content/:id
          if (req.method === 'PUT') {
            const body = await parseBody(req);
            if (body.__error) return json(res, 413, { error: body.__error });
            const { data, error } = await supabase.from('site_content').update({ ...body, updated_at: new Date().toISOString() }).eq('id', contentId).select().single();
            if (error) return json(res, 500, { error: error.message });
            await logActivity('admin', `${data.content_type || 'content'}.update`, data.content_type, contentId, { title: data.title }, ip);
            return json(res, 200, data);
          }

          // DELETE /api/content/:id
          if (req.method === 'DELETE') {
            const { data: existing } = await supabase.from('site_content').select('content_type, title').eq('id', contentId).single();
            const { error } = await supabase.from('site_content').delete().eq('id', contentId);
            if (error) return json(res, 500, { error: error.message });
            await logActivity('admin', `${existing?.content_type || 'content'}.delete`, existing?.content_type, contentId, { title: existing?.title }, ip);
            return json(res, 200, { success: true });
          }
        }

        return json(res, 404, { error: 'Not found' });
      }

      // Admin: meta CRUD
      if (apiPath === '/meta' || apiPath.startsWith('/meta/')) {
        const user = getUser();
        if (!user) return json(res, 401, { error: 'Unauthorized' });
        if (!supabase) return json(res, 503, { error: 'Supabase not configured' });

        // GET /api/meta — list all
        if (apiPath === '/meta' && req.method === 'GET') {
          const { data, error } = await supabase.from('page_meta').select('*').order('page_key');
          if (error) return json(res, 500, { error: error.message });
          return json(res, 200, data);
        }

        // PUT /api/meta/:pageKey — upsert
        const metaKey = apiPath.replace(/^\/meta\//, '');
        if (metaKey && req.method === 'PUT') {
          const body = await parseBody(req);
          if (body.__error) return json(res, 413, { error: body.__error });
          const { data, error } = await supabase.from('page_meta').upsert(
            { page_key: metaKey, ...body, updated_at: new Date().toISOString() },
            { onConflict: 'page_key' }
          ).select().single();
          if (error) return json(res, 500, { error: error.message });
          await logActivity('admin', 'meta.update', 'page_meta', metaKey, { title: body.title }, ip);
          return json(res, 200, data);
        }

        return json(res, 404, { error: 'Not found' });
      }

      // Admin: discount codes CRUD
      if (apiPath === '/discounts' || apiPath.startsWith('/discounts/')) {
        const user = getUser();
        if (!user) return json(res, 401, { error: 'Unauthorized' });
        if (!supabase) return json(res, 503, { error: 'Supabase not configured' });

        // GET /api/discounts
        if (apiPath === '/discounts' && req.method === 'GET') {
          const { data, error, count } = await supabase.from('discount_codes').select('*', { count: 'exact' }).order('created_at', { ascending: false });
          if (error) return json(res, 500, { error: error.message });
          return json(res, 200, { data, count });
        }

        // POST /api/discounts
        if (apiPath === '/discounts' && req.method === 'POST') {
          const body = await parseBody(req);
          if (body.__error) return json(res, 413, { error: body.__error });
          const { data, error } = await supabase.from('discount_codes').insert(body).select().single();
          if (error) return json(res, 500, { error: error.message });
          await logActivity('admin', 'discount.create', 'discount', data.id, { code: data.code }, ip);
          return json(res, 200, data);
        }

        // Discount by ID operations
        const discountId = apiPath.replace(/^\/discounts\//, '');
        if (discountId) {
          if (req.method === 'PUT') {
            const body = await parseBody(req);
            if (body.__error) return json(res, 413, { error: body.__error });
            const { data, error } = await supabase.from('discount_codes').update(body).eq('id', discountId).select().single();
            if (error) return json(res, 500, { error: error.message });
            await logActivity('admin', 'discount.update', 'discount', discountId, { code: data.code }, ip);
            return json(res, 200, data);
          }
          if (req.method === 'DELETE') {
            const { data: existing } = await supabase.from('discount_codes').select('code').eq('id', discountId).single();
            const { error } = await supabase.from('discount_codes').delete().eq('id', discountId);
            if (error) return json(res, 500, { error: error.message });
            await logActivity('admin', 'discount.delete', 'discount', discountId, { code: existing?.code }, ip);
            return json(res, 200, { success: true });
          }
        }

        return json(res, 404, { error: 'Not found' });
      }

      // Admin: site settings
      if (apiPath === '/settings' || apiPath.startsWith('/settings/')) {
        const user = getUser();
        if (!user) return json(res, 401, { error: 'Unauthorized' });
        if (!supabase) return json(res, 503, { error: 'Supabase not configured' });

        // GET /api/settings
        if (apiPath === '/settings' && req.method === 'GET') {
          const { data, error } = await supabase.from('site_settings').select('*').order('setting_key');
          if (error) return json(res, 500, { error: error.message });
          return json(res, 200, data);
        }

        // PUT /api/settings/:key
        const settingKey = apiPath.replace(/^\/settings\//, '');
        if (settingKey && req.method === 'PUT') {
          const body = await parseBody(req);
          if (body.__error) return json(res, 413, { error: body.__error });
          const { data, error } = await supabase.from('site_settings').upsert(
            { setting_key: settingKey, setting_value: body.value, description: body.description, updated_at: new Date().toISOString() },
            { onConflict: 'setting_key' }
          ).select().single();
          if (error) return json(res, 500, { error: error.message });
          await logActivity('admin', 'settings.update', 'settings', settingKey, { value: body.value }, ip);
          return json(res, 200, data);
        }

        return json(res, 404, { error: 'Not found' });
      }

      // Admin: question bank CRUD
      if (apiPath === '/questions' || apiPath.startsWith('/questions/')) {
        const user = getUser();
        if (!user) return json(res, 401, { error: 'Unauthorized' });
        if (!supabase) return json(res, 503, { error: 'Supabase not configured' });

        // GET /api/questions/stats
        if (apiPath === '/questions/stats' && req.method === 'GET') {
          const { data: all } = await supabase.from('question_bank').select('type, category, difficulty, active');
          const stats = {
            total: all?.length || 0,
            active: all?.filter(q => q.active).length || 0,
            byType: {},
            byCategory: {},
            byDifficulty: {},
          };
          all?.forEach(q => {
            stats.byType[q.type] = (stats.byType[q.type] || 0) + 1;
            stats.byCategory[q.category] = (stats.byCategory[q.category] || 0) + 1;
            if (q.difficulty) stats.byDifficulty[q.difficulty] = (stats.byDifficulty[q.difficulty] || 0) + 1;
          });
          return json(res, 200, stats);
        }

        // GET /api/questions
        if (apiPath === '/questions' && req.method === 'GET') {
          const type = url.searchParams.get('type');
          const category = url.searchParams.get('category');
          const difficulty = url.searchParams.get('difficulty');
          const active = url.searchParams.get('active');
          const limit = parseInt(url.searchParams.get('limit') || '50');
          const offset = parseInt(url.searchParams.get('offset') || '0');
          let query = supabase.from('question_bank').select('*', { count: 'exact' }).order('created_at', { ascending: false }).range(offset, offset + limit - 1);
          if (type) query = query.eq('type', type);
          if (category) query = query.eq('category', category);
          if (difficulty) query = query.eq('difficulty', difficulty);
          if (active !== null && active !== undefined) query = query.eq('active', active === 'true');
          const { data, error, count } = await query;
          if (error) return json(res, 500, { error: error.message });
          return json(res, 200, { data, count });
        }

        // POST /api/questions
        if (apiPath === '/questions' && req.method === 'POST') {
          const body = await parseBody(req);
          if (body.__error) return json(res, 413, { error: body.__error });
          const { data, error } = await supabase.from('question_bank').insert(body).select().single();
          if (error) return json(res, 500, { error: error.message });
          await logActivity('admin', 'question.create', 'question', data.id, { type: data.type, category: data.category }, ip);
          return json(res, 200, data);
        }

        // Question by ID operations
        const questionId = apiPath.replace(/^\/questions\//, '');
        if (questionId && questionId !== 'stats') {
          if (req.method === 'PUT') {
            const body = await parseBody(req);
            if (body.__error) return json(res, 413, { error: body.__error });
            const { data, error } = await supabase.from('question_bank').update(body).eq('id', questionId).select().single();
            if (error) return json(res, 500, { error: error.message });
            await logActivity('admin', 'question.update', 'question', questionId, { type: data.type }, ip);
            return json(res, 200, data);
          }
          if (req.method === 'DELETE') {
            const { error } = await supabase.from('question_bank').delete().eq('id', questionId);
            if (error) return json(res, 500, { error: error.message });
            await logActivity('admin', 'question.delete', 'question', questionId, {}, ip);
            return json(res, 200, { success: true });
          }
        }

        return json(res, 404, { error: 'Not found' });
      }

      // Admin: activity log
      if (apiPath === '/activity' && req.method === 'GET') {
        const user = getUser();
        if (!user) return json(res, 401, { error: 'Unauthorized' });
        if (!supabase) return json(res, 503, { error: 'Supabase not configured' });
        const limit = parseInt(url.searchParams.get('limit') || '50');
        const offset = parseInt(url.searchParams.get('offset') || '0');
        const action = url.searchParams.get('action');
        const resourceType = url.searchParams.get('resourceType');
        let query = supabase.from('admin_activity_log').select('*', { count: 'exact' }).order('created_at', { ascending: false }).range(offset, offset + limit - 1);
        if (action) query = query.eq('action', action);
        if (resourceType) query = query.eq('resource_type', resourceType);
        const { data, error, count } = await query;
        if (error) return json(res, 500, { error: error.message });
        return json(res, 200, { data, count });
      }

      // Admin: one-time content migration
      if (apiPath === '/admin/migrate-content' && req.method === 'POST') {
        const user = getUser();
        if (!user) return json(res, 401, { error: 'Unauthorized' });
        if (!supabase) return json(res, 503, { error: 'Supabase not configured' });

        const results = { blog: 0, testimonials: 0, meta: 0, settings: 0, errors: [] };

        try {
          // Migrate blog posts
          const blogData = readJSON(join(DATA_DIR, 'blog-migration-source.json'), null);
          if (blogData) {
            for (const post of blogData) {
              const { error } = await supabase.from('site_content').upsert({
                content_type: 'blog_post',
                content_key: post.slug,
                title: post.title,
                content_json: post,
                status: 'published',
                published_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              }, { onConflict: 'content_key' });
              if (error) results.errors.push(`blog:${post.slug}:${error.message}`);
              else results.blog++;
            }
          }

          // Migrate testimonials
          const testiData = readJSON(join(DATA_DIR, 'testimonials-migration-source.json'), null);
          if (testiData) {
            for (const t of testiData) {
              const key = `testimonial-${t.name?.toLowerCase().replace(/\s+/g, '-')}-${t.metric?.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20)}`;
              const { error } = await supabase.from('site_content').upsert({
                content_type: 'testimonial',
                content_key: key,
                title: `${t.name} — ${t.title}`,
                content_json: t,
                status: 'published',
                published_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              }, { onConflict: 'content_key' });
              if (error) results.errors.push(`testimonial:${key}:${error.message}`);
              else results.testimonials++;
            }
          }

          await logActivity('admin', 'migration.run', 'system', null, results, ip);
          return json(res, 200, { success: true, results });
        } catch (e) {
          return json(res, 500, { error: e.message, results });
        }
      }

      // Admin: dashboard stats
      if (apiPath === '/dashboard/stats' && req.method === 'GET') {
        const user = getUser();
        if (!user) return json(res, 401, { error: 'Unauthorized' });
        if (!supabase) return json(res, 503, { error: 'Supabase not configured' });

        const [enrollments, certificates, content, discounts, activity] = await Promise.all([
          supabase.from('enrollments').select('id, status, total_paise', { count: 'exact' }),
          supabase.from('certificates').select('id, status, issued_at', { count: 'exact' }),
          supabase.from('site_content').select('id, content_type, status', { count: 'exact' }),
          supabase.from('discount_codes').select('id, active, used_count'),
          supabase.from('admin_activity_log').select('id, action, created_at').order('created_at', { ascending: false }).limit(10),
        ]);

        const now = new Date();
        const thisMonth = enrollments.data?.filter(e => {
          const d = new Date(e.created_at);
          return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        }) || [];

        return json(res, 200, {
          enrollments: {
            total: enrollments.count || 0,
            paid: enrollments.data?.filter(e => e.status === 'paid' || e.status === 'confirmed').length || 0,
            thisMonth: thisMonth.length,
            revenue: thisMonth.reduce((sum, e) => sum + (e.total_paise || 0), 0),
          },
          certificates: {
            total: certificates.count || 0,
            active: certificates.data?.filter(c => c.status === 'active').length || 0,
            revoked: certificates.data?.filter(c => c.status === 'revoked').length || 0,
          },
          content: {
            total: content.count || 0,
            published: content.data?.filter(c => c.status === 'published').length || 0,
            drafts: content.data?.filter(c => c.status === 'draft').length || 0,
            blogPosts: content.data?.filter(c => c.content_type === 'blog_post').length || 0,
          },
          discounts: {
            total: discounts.data?.length || 0,
            active: discounts.data?.filter(d => d.active).length || 0,
          },
          recentActivity: activity.data || [],
        });
      }

      return json(res, 404, { error: 'Not found' });
    } catch (e) {
      return json(res, 500, { error: e.message });
    }
  }

  // This function only serves /api/* — static assets and the SPA fallback
  // are handled by the platform (see vercel.json rewrites). Anything else
  // reaching here is a miss.
  return json(res, 404, { error: 'Not found' });
}
