import { buildQuery, request } from "./apiClient.js";

export const orderService = {
  createOrder(payload) {
    return request("/api/orders", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },
  trackOrder(params) {
    return request(`/api/orders/track${buildQuery(params)}`);
  },
  getOrders(params) {
    return request(`/api/orders${buildQuery(params)}`, { auth: true });
  },
  getOrder(id) {
    return request(`/api/orders/${id}`, { auth: true });
  },
  updateOrderStatus(id, status) {
    return request(`/api/orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
      auth: true
    });
  },
  updateOrderPaymentStatus(id, paymentStatus) {
    return request(`/api/orders/${id}/payment`, {
      method: "PATCH",
      body: JSON.stringify({ paymentStatus }),
      auth: true
    });
  }
};
