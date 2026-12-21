import { buildQuery, request } from "./apiClient.js";

export const categoryService = {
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
  }
};
