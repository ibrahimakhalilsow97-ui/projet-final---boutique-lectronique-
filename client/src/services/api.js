const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");
const TOKEN_KEY = "electronik_admin_token";

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function setAuthToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function clearAuthToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function request(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };

  if (options.auth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json") ? await response.json() : null;

  if (!response.ok) {
    const message = data?.message || `Erreur HTTP ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

function buildQuery(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    searchParams.set(key, String(value));
  });
  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

export const api = {
  getProducts(params) {
    return request(`/api/products${buildQuery(params)}`);
  },
  getProduct(id) {
    return request(`/api/products/${id}`);
  },
  createProduct(payload) {
    return request("/api/products", {
      method: "POST",
      body: JSON.stringify(payload),
      auth: true
    });
  },
  updateProduct(id, payload) {
    return request(`/api/products/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
      auth: true
    });
  },
  adjustProductStock(id, delta) {
    return request(`/api/products/${id}/stock`, {
      method: "PATCH",
      body: JSON.stringify({ delta }),
      auth: true
    });
  },
  deleteProduct(id) {
    return request(`/api/products/${id}`, { method: "DELETE", auth: true });
  },

  getCategories(params) {
    return request(`/api/categories${buildQuery(params)}`);
  },
  getCategory(id) {
    return request(`/api/categories/${id}`);
  },
  createCategory(payload) {
    return request("/api/categories", {
      method: "POST",
      body: JSON.stringify(payload),
      auth: true
    });
  },
  updateCategory(id, payload) {
    return request(`/api/categories/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
      auth: true
    });
  },
  deleteCategory(id) {
    return request(`/api/categories/${id}`, { method: "DELETE", auth: true });
  },
  login(payload) {
    return request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },
  me() {
    return request("/api/auth/me", { auth: true });
  },

  createOrder(payload) {
    return request("/api/orders", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },
  getOrders(params) {
    return request(`/api/orders${buildQuery(params)}`, { auth: true });
  },
  updateOrderStatus(id, status) {
    return request(`/api/orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
      auth: true
    });
  }
};

export function formatPriceFCFA(value) {
  const number = Number(value || 0);
  return new Intl.NumberFormat("fr-FR").format(number) + " FCFA";
}

export function getApiBaseUrl() {
  return API_BASE_URL;
}
