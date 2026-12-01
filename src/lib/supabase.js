import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = supabaseUrl && supabaseKey
  ? createClient(supabaseUrl, supabaseKey)
  : null;

// Enrollment operations
export async function createEnrollment(enrollment) {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('enrollments')
    .insert(enrollment)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function createRosterEntries(entries) {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('roster')
    .insert(entries)
    .select();
  if (error) throw error;
  return data;
}

// Escape LIKE wildcards to prevent injection via % or _
function escapeLike(str) {
  return str.replace(/[%_]/g, match => '\\' + match);
}

// Search certificate by ID or name
export async function searchCertificate(query) {
  if (!supabase) throw new Error('Supabase not configured');
  const q = query.trim();
  
  // Try exact cert_id match first
  const { data: byId } = await supabase
    .from('certificates')
    .select('cert_id, candidate_name, company_name, course_name, completion_date, status, issued_at, score')
    .eq('cert_id', q.toUpperCase())
    .single();
  
  if (byId) return byId;
  
  // Try name search (case-insensitive partial match, with LIKE wildcard escaping)
  const safeQ = escapeLike(q);
  const { data: byName } = await supabase
    .from('certificates')
    .select('cert_id, candidate_name, company_name, course_name, completion_date, status, issued_at, score')
    .ilike('candidate_name', `%${safeQ}%`)
    .order('issued_at', { ascending: false })
    .limit(5);
  
  if (byName && byName.length > 0) return byName[0];
  
  return null;
}

export async function listCertificates({ company, name, status, limit = 50, offset = 0 } = {}) {
  if (!supabase) throw new Error('Supabase not configured');
  let query = supabase
    .from('certificates')
    .select('*', { count: 'exact' })
    .order('issued_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (company) query = query.ilike('company_name', `%${escapeLike(company)}%`);
  if (name) query = query.ilike('candidate_name', `%${escapeLike(name)}%`);
  if (status) query = query.eq('status', status);

  const { data, error, count } = await query;
  if (error) throw error;
  return { data, count };
}

export async function issueCertificate(cert) {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('certificates')
    .insert(cert)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function revokeCertificate(certId, revokedBy) {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('certificates')
    .update({ status: 'revoked', revoked_at: new Date().toISOString(), revoked_by: revokedBy })
    .eq('cert_id', certId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function addAuditLog(entry) {
  if (!supabase) throw new Error('Supabase not configured');
  const { error } = await supabase
    .from('cert_audit_log')
    .insert(entry);
  if (error) throw error;
}

export async function listAuditLog({ limit = 100, offset = 0 } = {}) {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('cert_audit_log')
    .select('*')
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) throw error;
  return data;
}

// Assessment operations
export async function getAssessmentAttempts(rosterId) {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('assessment_attempts')
    .select('*')
    .eq('roster_id', rosterId)
    .order('attempt_number');
  if (error) throw error;
  return data;
}

export async function createAssessmentAttempt(attempt) {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('assessment_attempts')
    .insert(attempt)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateAssessmentAttempt(id, updates) {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('assessment_attempts')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getActiveQuestions(category) {
  if (!supabase) throw new Error('Supabase not configured');
  let query = supabase
    .from('question_bank')
    .select('*')
    .eq('active', true);
  if (category) query = query.eq('category', category);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

// Enrollment listing (admin)
export async function listEnrollments({ limit = 50, offset = 0 } = {}) {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error, count } = await supabase
    .from('enrollments')
    .select('*, roster(*)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) throw error;
  return { data, count };
}

// ── Site Content CRUD ──────────────────────────────────────────

export async function listContent({ contentType, status, limit = 50, offset = 0 } = {}) {
  if (!supabase) throw new Error('Supabase not configured');
  let query = supabase
    .from('site_content')
    .select('*', { count: 'exact' })
    .order('updated_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (contentType) query = query.eq('content_type', contentType);
  if (status) query = query.eq('status', status);

  const { data, error, count } = await query;
  if (error) throw error;
  return { data, count };
}

export async function getContent(id) {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('site_content')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

export async function getContentByKey(contentKey) {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('site_content')
    .select('*')
    .eq('content_key', contentKey)
    .single();
  if (error) throw error;
  return data;
}

export async function createContent(item) {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('site_content')
    .insert({ ...item, updated_at: new Date().toISOString() })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateContent(id, updates) {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('site_content')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteContent(id) {
  if (!supabase) throw new Error('Supabase not configured');
  const { error } = await supabase
    .from('site_content')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

// ── Page Meta CRUD ─────────────────────────────────────────────

export async function listPageMeta() {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('page_meta')
    .select('*')
    .order('page_key');
  if (error) throw error;
  return data;
}

export async function getPageMeta(pageKey) {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('page_meta')
    .select('*')
    .eq('page_key', pageKey)
    .single();
  if (error) throw error;
  return data;
}

export async function upsertPageMeta(pageKey, meta) {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('page_meta')
    .upsert({ page_key: pageKey, ...meta, updated_at: new Date().toISOString() }, { onConflict: 'page_key' })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ── Discount Codes CRUD ────────────────────────────────────────

export async function listDiscountCodes({ active, limit = 50, offset = 0 } = {}) {
  if (!supabase) throw new Error('Supabase not configured');
  let query = supabase
    .from('discount_codes')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (active !== undefined) query = query.eq('active', active);

  const { data, error, count } = await query;
  if (error) throw error;
  return { data, count };
}

export async function createDiscountCode(code) {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('discount_codes')
    .insert(code)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateDiscountCode(id, updates) {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('discount_codes')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteDiscountCode(id) {
  if (!supabase) throw new Error('Supabase not configured');
  const { error } = await supabase
    .from('discount_codes')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

// ── Site Settings CRUD ─────────────────────────────────────────

export async function listSettings() {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('site_settings')
    .select('*')
    .order('setting_key');
  if (error) throw error;
  return data;
}

export async function getSetting(key) {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('site_settings')
    .select('*')
    .eq('setting_key', key)
    .single();
  if (error) throw error;
  return data;
}

export async function upsertSetting(key, value, description) {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('site_settings')
    .upsert(
      { setting_key: key, setting_value: value, description, updated_at: new Date().toISOString() },
      { onConflict: 'setting_key' }
    )
    .select()
    .single();
  if (error) throw error;
  return data;
}

// ── Admin Activity Log ─────────────────────────────────────────

export async function logActivity(entry) {
  if (!supabase) throw new Error('Supabase not configured');
  const { error } = await supabase
    .from('admin_activity_log')
    .insert(entry);
  if (error) throw error;
}

export async function listActivity({ limit = 50, offset = 0, action, resourceType } = {}) {
  if (!supabase) throw new Error('Supabase not configured');
  let query = supabase
    .from('admin_activity_log')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (action) query = query.eq('action', action);
  if (resourceType) query = query.eq('resource_type', resourceType);

  const { data, error, count } = await query;
  if (error) throw error;
  return { data, count };
}

// ── Question Bank CRUD ─────────────────────────────────────────

export async function listQuestions({ type, category, difficulty, active, limit = 50, offset = 0 } = {}) {
  if (!supabase) throw new Error('Supabase not configured');
  let query = supabase
    .from('question_bank')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (type) query = query.eq('type', type);
  if (category) query = query.eq('category', category);
  if (difficulty) query = query.eq('difficulty', difficulty);
  if (active !== undefined) query = query.eq('active', active);

  const { data, error, count } = await query;
  if (error) throw error;
  return { data, count };
}

export async function createQuestion(question) {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('question_bank')
    .insert(question)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateQuestion(id, updates) {
  if (!supabase) throw new Error('Supabase not configured');
  const { data, error } = await supabase
    .from('question_bank')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteQuestion(id) {
  if (!supabase) throw new Error('Supabase not configured');
  const { error } = await supabase
    .from('question_bank')
    .delete()
    .eq('id', id);
  if (error) throw error;
}

// CSV export with pagination
export async function exportCertificatesCSV() {
  const PAGE_SIZE = 1000;
  let offset = 0;
  const allData = [];
  while (true) {
    const { data } = await listCertificates({ limit: PAGE_SIZE, offset });
    if (!data?.length) break;
    allData.push(...data);
    if (data.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }
  if (!allData.length) return '';
  const headers = ['cert_id', 'candidate_name', 'company_name', 'completion_date', 'status', 'issued_at'];
  const rows = allData.map(c => headers.map(h => `"${(c[h] || '').toString().replace(/"/g, '""')}"`).join(','));
  return [headers.join(','), ...rows].join('\n');
}
