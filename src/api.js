const TOKEN_KEY = 'diar_token';
const API_BASE = String(import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export function mediaUrl(url) {
  if (!url) return '';
  if (/^(?:https?:|data:|blob:)/i.test(url)) return url;
  if (url.startsWith('/uploads/')) return `${API_BASE}${url}`;
  return url;
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
}

export class ApiError extends Error {
  constructor(message, code = 'ERROR', status = 0, data = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.data = data;
  }
}

function queryString(params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

async function request(path, { method = 'GET', body, token = getToken(), signal } = {}) {
  const headers = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (body !== undefined && body !== null) {
    if (body instanceof FormData) {
      payload = body;
    } else {
      headers['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { method, headers, body: payload, signal });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new ApiError('Network request failed', 'NETWORK', 0);
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    throw new ApiError(
      data?.error || `Request failed (${response.status})`,
      data?.code || 'ERROR',
      response.status,
      data || {},
    );
  }
  return data;
}

export const api = {
  request,
  meta: () => request('/api/meta'),
  health: () => request('/api/health'),

  auth: {
    login: (payload) => request('/api/auth/login', { method: 'POST', body: payload, token: '' }),
    register: (payload) => request('/api/auth/register', { method: 'POST', body: payload, token: '' }),
    me: (token) => request('/api/auth/me', { token }),
  },

  uploadPhoto: (file) => {
    const form = new FormData();
    form.append('photo', file);
    return request('/api/uploads', { method: 'POST', body: form });
  },

  listings: (params = {}, options = {}) => request(`/api/listings${queryString(params)}`, options),
  listing: (id) => request(`/api/listings/${encodeURIComponent(id)}`),
  saveListing: (id) => request(`/api/listings/${encodeURIComponent(id)}/save`, { method: 'POST' }),
  markListingSold: (id) => request(`/api/listings/${encodeURIComponent(id)}/sold`, { method: 'POST' }),

  posts: (params = {}, options = {}) => request(`/api/posts${queryString(params)}`, options),
  createPost: (payload) => request('/api/posts', { method: 'POST', body: payload }),
  likePost: (id) => request(`/api/posts/${encodeURIComponent(id)}/like`, { method: 'POST' }),
  addComment: (id, body) =>
    request(`/api/posts/${encodeURIComponent(id)}/comments`, { method: 'POST', body: { body } }),

  createOffer: (payload) => request('/api/offers', { method: 'POST', body: payload }),
  respondOffer: (id, action) =>
    request(`/api/offers/${encodeURIComponent(id)}/respond`, { method: 'POST', body: { action } }),

  conversations: () => request('/api/conversations'),
  conversation: (id) => request(`/api/conversations/${encodeURIComponent(id)}`),
  startConversation: (payload) => request('/api/conversations', { method: 'POST', body: payload }),
  sendMessage: (id, body) =>
    request(`/api/conversations/${encodeURIComponent(id)}/messages`, { method: 'POST', body: { body } }),

  notifications: () => request('/api/notifications'),
  markNotificationsRead: () => request('/api/notifications/read', { method: 'POST' }),
  badges: () => request('/api/me/badges'),
  overview: () => request('/api/me/overview'),

  report: (payload) => request('/api/reports', { method: 'POST', body: payload }),
};
