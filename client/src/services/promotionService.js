import { buildQuery, request } from "./apiClient.js";

export const promotionService = {
  getPromotions(params) { return request(`/api/promotions${buildQuery(params)}`, { auth: true }); },
  createPromotion(payload) { return request("/api/promotions", { method: "POST", body: JSON.stringify(payload), auth: true }); },
  updatePromotion(id, payload) { return request(`/api/promotions/${id}`, { method: "PATCH", body: JSON.stringify(payload), auth: true }); },
  disablePromotion(id) { return request(`/api/promotions/${id}`, { method: "DELETE", auth: true }); }
};
