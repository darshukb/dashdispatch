const API_BASE = import.meta.env.VITE_API_URL || '';

function getToken() {
  return localStorage.getItem('dd_token');
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 204) {
    return null;
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const message =
      (data && typeof data === 'object' && (data.detail || data.message)) ||
      (typeof data === 'string' && data) ||
      `Request failed (${response.status})`;
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return data;
}

export const api = {
  // Auth
  login: (email, password) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => request('/api/auth/me'),
  updateProfile: (payload) =>
    request('/api/auth/profile', { method: 'PUT', body: JSON.stringify(payload) }),

  // Dashboard
  getDashboardStats: () => request('/api/dashboard/stats'),

  // Orders
  getOrders: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== 'All')
    ).toString();
    return request(`/api/orders${qs ? `?${qs}` : ''}`);
  },
  createOrder: (payload) =>
    request('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),
  updateOrder: (id, payload) =>
    request(`/api/orders/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  completeOrder: (id) => request(`/api/orders/${id}/complete`, { method: 'POST' }),
  cancelOrder: (id) => request(`/api/orders/${id}/cancel`, { method: 'POST' }),
  deleteOrder: (id) => request(`/api/orders/${id}`, { method: 'DELETE' }),

  // Riders
  getRiders: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== 'All')
    ).toString();
    return request(`/api/riders${qs ? `?${qs}` : ''}`);
  },
  createRider: (payload) =>
    request('/api/riders', { method: 'POST', body: JSON.stringify(payload) }),
  updateRider: (id, payload) =>
    request(`/api/riders/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  toggleRiderStatus: (id, availability_status) =>
    request(`/api/riders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ availability_status }),
    }),
  deleteRider: (id) => request(`/api/riders/${id}`, { method: 'DELETE' }),

  // Assignments
  getRecommendations: (orderId) => request(`/api/assignments/recommendations/${orderId}`),
  autoAssign: (orderId) => request(`/api/assignments/auto/${orderId}`, { method: 'POST' }),
  autoAssignAll: () => request('/api/assignments/auto-assign-all', { method: 'POST' }),
  manualAssign: (payload) =>
    request('/api/assignments/manual', { method: 'POST', body: JSON.stringify(payload) }),
  getAssignmentHistory: () => request('/api/assignments/history'),

  // Analytics
  getAnalytics: () => request('/api/analytics/summary'),
  exportCsvUrl: () => `${API_BASE}/api/analytics/export/csv`,

  // Notifications
  getNotifications: () => request('/api/notifications'),
  markNotificationRead: (id) => request(`/api/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => request('/api/notifications/mark-all-read', { method: 'POST' }),
  deleteNotification: (id) => request(`/api/notifications/${id}`, { method: 'DELETE' }),

  // Settings
  getSettings: () => request('/api/settings'),
  updateSettings: (payload) =>
    request('/api/settings', { method: 'PUT', body: JSON.stringify(payload) }),
};
