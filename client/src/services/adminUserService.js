import { buildQuery, request } from "./apiClient.js";

export const adminUserService = {
  getUsers(params) { return request(`/api/admin-users${buildQuery(params)}`, { auth: true }); },
  getPermissions() { return request("/api/admin-users/permissions", { auth: true }); },
  createUser(payload) { return request("/api/admin-users", { method: "POST", body: JSON.stringify(payload), auth: true }); },
  updateUser(id, payload) { return request(`/api/admin-users/${id}`, { method: "PATCH", body: JSON.stringify(payload), auth: true }); },
  disableUser(id) { return request(`/api/admin-users/${id}`, { method: "DELETE", auth: true }); }
};
