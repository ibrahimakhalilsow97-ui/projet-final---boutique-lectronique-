import { buildQuery, request } from "./apiClient.js";

export const productService = {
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
  }
};
