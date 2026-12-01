const API_URL = import.meta.env.VITE_API_URL || '/api';

const getToken = () => localStorage.getItem('tgb_admin_token');

function getCsrfToken() {
  const token = getToken();
  if (!token) return '';
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const ts = Math.floor(Date.now() / 300000); // rotates every 5 min
    return btoa(`${payload.role || 'admin'}:${ts}`);
  } catch {
    return '';
  }
}

const request = async (path, options = {}) => {
  const token = getToken();
  const csrf = getCsrfToken();
  const res = await fetch(`${API_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.method && options.method !== 'GET' ? { 'X-CSRF-Token': csrf } : {}),
    },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
};

// ── Auth ───────────────────────────────────────────────────────

export const loginRequest = async (password) => {
  const data = await request('/login', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
  return data;
};

export const setupMfa = async () => {
  return request('/auth/mfa/setup', { method: 'POST' });
};

export const verifyMfa = async (code, tempToken) => {
  return request('/auth/mfa/verify', {
    method: 'POST',
    body: JSON.stringify({ code, tempToken }),
  });
};

// ── Blog Content ───────────────────────────────────────────────

export const listPosts = async (params = {}) => {
  const qs = new URLSearchParams({ type: 'blog_post', ...params }).toString();
  return request(`/content?${qs}`);
};

export const getPost = async (id) => {
  return request(`/content/${id}`);
};

export const createPost = async (post) => {
  return request('/content', {
    method: 'POST',
    body: JSON.stringify({ ...post, content_type: 'blog_post' }),
  });
};

export const updatePost = async (id, updates) => {
  return request(`/content/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  });
};

export const deletePost = async (id) => {
  return request(`/content/${id}`, { method: 'DELETE' });
};

export const publishPost = async (id) => {
  return request(`/content/${id}/publish`, { method: 'PUT' });
};

// ── Page Meta / SEO ────────────────────────────────────────────

export const listMeta = async () => {
  return request('/meta');
};

export const upsertMeta = async (pageKey, meta) => {
  return request(`/meta/${pageKey}`, {
    method: 'PUT',
    body: JSON.stringify(meta),
  });
};

// ── Discount Codes ─────────────────────────────────────────────

export const listDiscounts = async (params = {}) => {
  const qs = new URLSearchParams(params).toString();
  return request(`/discounts?${qs}`);
};

export const createDiscount = async (code) => {
  return request('/discounts', {
    method: 'POST',
    body: JSON.stringify(code),
  });
};

export const updateDiscount = async (id, updates) => {
  return request(`/discounts/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  });
};

export const deleteDiscount = async (id) => {
  return request(`/discounts/${id}`, { method: 'DELETE' });
};

// ── Site Settings ──────────────────────────────────────────────

export const listSettings = async () => {
  return request('/settings');
};

export const updateSetting = async (key, value, description) => {
  return request(`/settings/${key}`, {
    method: 'PUT',
    body: JSON.stringify({ value, description }),
  });
};

// ── Questions ──────────────────────────────────────────────────

export const listQuestions = async (params = {}) => {
  const qs = new URLSearchParams(params).toString();
  return request(`/questions?${qs}`);
};

export const createQuestion = async (question) => {
  return request('/questions', {
    method: 'POST',
    body: JSON.stringify(question),
  });
};

export const updateQuestion = async (id, updates) => {
  return request(`/questions/${id}`, {
    method: 'PUT',
    body: JSON.stringify(updates),
  });
};

export const deleteQuestion = async (id) => {
  return request(`/questions/${id}`, { method: 'DELETE' });
};

export const getQuestionStats = async () => {
  return request('/questions/stats');
};

// ── Activity Log ───────────────────────────────────────────────

export const listActivity = async (params = {}) => {
  const qs = new URLSearchParams(params).toString();
  return request(`/activity?${qs}`);
};

// ── Legacy (keep for backward compat) ──────────────────────────

export const fetchPosts = async () => {
  return request('/posts');
};

export const savePosts = async (posts) => {
  return request('/posts', {
    method: 'PUT',
    body: JSON.stringify(posts),
  });
};

export const fetchCTAs = async () => {
  return request('/ctas');
};

export const saveCTAs = async (ctas) => {
  return request('/ctas', {
    method: 'PUT',
    body: JSON.stringify(ctas),
  });
};
