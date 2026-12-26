const isLocalHost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

const API_BASE = process.env.REACT_APP_API_URL || (isLocalHost ? 'http://localhost:5001/api' : '/api');

// Deduplicates identical concurrent GET requests (e.g. React StrictMode double-mount in dev)
const inFlightGets = new Map();

export function getSessionId() {
  let sid = window.localStorage.getItem('asopalav_session_id');
  if (!sid) {
    sid = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    window.localStorage.setItem('asopalav_session_id', sid);
  }
  return sid;
}

export function getAuthToken() {
  return window.localStorage.getItem('auth_token') || '';
}

async function request(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const token = getAuthToken();
  const dedupeKey = method === 'GET' ? `${token}:${path}` : null;

  if (dedupeKey && inFlightGets.has(dedupeKey)) {
    return inFlightGets.get(dedupeKey);
  }

  const headers = {
    'Content-Type': 'application/json',
    'x-session-id': getSessionId(),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const promise = (async () => {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      method,
      headers
    });

    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      const err = new Error(data?.message || `Request failed (${response.status})`);
      err.status = response.status;
      err.data = data;
      throw err;
    }

    return data;
  })();

  if (dedupeKey) {
    inFlightGets.set(dedupeKey, promise);
    promise.finally(() => {
      inFlightGets.delete(dedupeKey);
    });
  }

  return promise;
}

export const api = {
  baseUrl: API_BASE,

  // Auth
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/auth/me'),

  // Catalog, Categories, Config & Stores
  getSiteConfig: () => request('/site-config'),
  getFilters: (category = '') =>
    request(`/filters${category ? `?category=${encodeURIComponent(category)}` : ''}`),
  getCategories: () => request('/categories'),
  getProducts: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    ).toString();
    return request(`/products${qs ? `?${qs}` : ''}`);
  },
  getFeatured: () => request('/products/featured'),
  getProductById: (id) => request(`/products/${id}`),
  getStores: () => request('/stores'),
  getStoreById: (id) => request(`/stores/${id}`),

  // Cart
  getCart: () => request('/cart'),
  addCartItem: (payload) =>
    request('/cart/items', { method: 'POST', body: JSON.stringify(payload) }),
  updateCartItem: (productId, payload) =>
    request(`/cart/items/${productId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  removeCartItem: (productId, selectedSize) => {
    const qs = selectedSize ? `?selectedSize=${encodeURIComponent(selectedSize)}` : '';
    return request(`/cart/items/${productId}${qs}`, { method: 'DELETE' });
  },
  clearCart: () => request('/cart', { method: 'DELETE' }),

  // Wishlist
  getWishlist: () => request('/wishlist'),
  toggleWishlist: (product) =>
    request('/wishlist/toggle', {
      method: 'POST',
      body: JSON.stringify({ productId: product.id, product })
    }),
  removeWishlistItem: (productId) =>
    request(`/wishlist/${productId}`, { method: 'DELETE' }),

  // Coupons, Orders & Bill / Invoice
  getCoupons: () => request('/coupons'),
  validateCoupon: (code, amount) =>
    request('/coupons/validate', { method: 'POST', body: JSON.stringify({ code, amount }) }),
  placeOrder: (payload) =>
    request('/orders', { method: 'POST', body: JSON.stringify(payload) }),
  getOrders: () => request('/orders'),
  getOrder: (orderNumber) => request(`/orders/${orderNumber}`),
  getInvoiceJson: (orderNumber) => request(`/orders/${orderNumber}/invoice`),
  getInvoiceHtmlUrl: (orderNumber) => `${API_BASE}/orders/${orderNumber}/invoice?format=html`,
  cancelOrder: (orderNumber) =>
    request(`/orders/${orderNumber}/cancel`, { method: 'PATCH' }),

  // Concierge, Video Calls, Newsletter & Delivery
  submitContact: (payload) =>
    request('/contact', { method: 'POST', body: JSON.stringify(payload) }),
  bookVideoCall: (payload) =>
    request('/video-calls', { method: 'POST', body: JSON.stringify(payload) }),
  subscribeNewsletter: (email) =>
    request('/newsletter', { method: 'POST', body: JSON.stringify({ email }) }),
  checkDelivery: (pincode) =>
    request('/delivery/check', { method: 'POST', body: JSON.stringify({ pincode }) }),

  // AI Styling Concierge Chatbot
  chat: (message, history = []) =>
    request('/chat', { method: 'POST', body: JSON.stringify({ message, history }) }),

  // Admin Panel (RBAC: requires admin JWT)
  getAdminStats: () => request('/admin/stats'),
  getAdminOrders: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    ).toString();
    return request(`/admin/orders${qs ? `?${qs}` : ''}`);
  },
  updateAdminOrderStatus: (orderNumber, payload) =>
    request(`/admin/orders/${orderNumber}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    }),
  getAdminProducts: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    ).toString();
    return request(`/admin/products${qs ? `?${qs}` : ''}`);
  },
  createAdminProduct: (payload) =>
    request('/admin/products', { method: 'POST', body: JSON.stringify(payload) }),
  updateAdminProduct: (id, payload) =>
    request(`/admin/products/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteAdminProduct: (id) =>
    request(`/admin/products/${id}`, { method: 'DELETE' }),
  getAdminInquiries: () => request('/admin/inquiries')
};

export default api;
