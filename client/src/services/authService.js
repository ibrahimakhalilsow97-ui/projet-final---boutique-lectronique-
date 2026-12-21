import { request } from "./apiClient.js";

export const authService = {
  login(payload) {
    return request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },
  me() {
    return request("/api/auth/me", { auth: true });
  }
};
