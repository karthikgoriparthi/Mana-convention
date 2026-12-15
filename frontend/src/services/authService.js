import api from "./api";

export const authService = {
  async login(username, password) {
    const { data } = await api.post("/auth/login/", { username, password });
    localStorage.setItem("access_token", data.access);
    localStorage.setItem("refresh_token", data.refresh);
    localStorage.setItem("user", JSON.stringify(data.user));
    return data;
  },

  async logout() {
    const refresh = localStorage.getItem("refresh_token");
    const access = localStorage.getItem("access_token");
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");
    if (refresh && access) {
      try {
        await api.post(
          "/auth/logout/",
          { refresh },
          { headers: { Authorization: `Bearer ${access}` } }
        );
      } catch {
        // Ignore errors if token is already expired or blacklisted
      }
    }
  },

  async getMe() {
    const { data } = await api.get("/auth/me/");
    localStorage.setItem("user", JSON.stringify(data));
    return data;
  },

  async changePassword(payload) {
    const { data } = await api.post("/auth/change-password/", payload);
    return data;
  },

  getStaff: (params) => api.get("/auth/staff/", { params }).then((r) => r.data),
  createStaff: (payload) => api.post("/auth/staff/", payload).then((r) => r.data),
  updateStaff: (id, payload) =>
    api.patch(`/auth/staff/${id}/`, payload).then((r) => r.data),
  deleteStaff: (id) => api.delete(`/auth/staff/${id}/`),
};
