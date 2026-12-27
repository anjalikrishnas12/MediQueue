const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const TOKEN_STORAGE_KEY = 'mediqueue_staff_token';

export function getStoredAuthToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch (_err) {
    return '';
  }
}

export function setStoredAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch (_err) {
    // Ignore storage errors (e.g. private browsing restrictions)
  }
}

async function request(path, options = {}) {
  const { method = 'GET', body, auth = false, signal } = options;
  const headers = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = getStoredAuthToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (_err) {
    const error = new Error(
      'Unable to reach the server. Please verify the backend is running and try again.'
    );
    error.status = 0;
    throw error;
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch (_err) {
    payload = null;
  }

  if (!response.ok) {
    const error = new Error(payload?.message || `Request failed (${response.status}).`);
    error.status = response.status;
    error.errors = payload?.errors || {};
    throw error;
  }

  return payload;
}

export const api = {
  getDepartments: () => request('/departments'),
  createToken: (data) => request('/tokens', { method: 'POST', body: data }),
  lookupToken: (tokenNumber, date) => {
    const query = date ? `?date=${encodeURIComponent(date)}` : '';
    return request(`/tokens/${encodeURIComponent(tokenNumber)}${query}`);
  },
  getPublicQueue: (department) => request(`/queue/${encodeURIComponent(department)}`),

  loginStaff: (credentials) => request('/auth/login', { method: 'POST', body: credentials }),
  getCurrentStaff: () => request('/auth/me', { auth: true }),

  getAdminSummary: (date) => {
    const query = date ? `?date=${encodeURIComponent(date)}` : '';
    return request(`/admin/summary${query}`, { auth: true });
  },
  getAdminTokens: (params = {}) => {
    const searchParams = new URLSearchParams();
    if (params.department && params.department !== 'All') {
      searchParams.set('department', params.department);
    }
    if (params.status && params.status !== 'All') {
      searchParams.set('status', params.status);
    }
    if (params.search && params.search.trim()) {
      searchParams.set('search', params.search.trim());
    }
    if (params.date) {
      searchParams.set('date', params.date);
    }
    const qs = searchParams.toString();
    return request(`/admin/tokens${qs ? `?${qs}` : ''}`, { auth: true });
  },
  updateTokenStatus: (id, status) =>
    request(`/admin/tokens/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { status },
      auth: true,
    }),
  callNextToken: (department) =>
    request('/admin/tokens/call-next', {
      method: 'POST',
      body: department && department !== 'All' ? { department } : {},
      auth: true,
    }),
};
