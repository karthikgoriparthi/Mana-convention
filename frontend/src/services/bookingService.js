import api from "./api";

export const bookingService = {
  getDashboard: (params) =>
    api.get("/admin/dashboard/", { params }).then((r) => r.data),
  getCalendar: (params) =>
    api.get("/admin/calendar/", { params }).then((r) => r.data),
  getBookings: (params) =>
    api.get("/admin/bookings/", { params }).then((r) => r.data),
  checkAvailability: (params) =>
    api.get("/admin/availability/", { params }).then((r) => r.data),
  getBooking: (id) => api.get(`/admin/bookings/${id}/`).then((r) => r.data),
  createBooking: (payload) =>
    api.post("/admin/bookings/", payload).then((r) => r.data),
  updateBooking: (id, payload) =>
    api.patch(`/admin/bookings/${id}/`, payload).then((r) => r.data),
  cancelBooking: (id) =>
    api.post(`/admin/bookings/${id}/cancel/`).then((r) => r.data),

  getInquiries: (params) =>
    api.get("/admin/inquiries/", { params }).then((r) => r.data),
  updateInquiry: (id, payload) =>
    api.patch(`/admin/inquiries/${id}/`, payload).then((r) => r.data),
  convertInquiry: (id, payload) =>
    api.post(`/admin/inquiries/${id}/convert/`, payload).then((r) => r.data),

  getAvailabilityBlocks: (params) =>
    api.get("/admin/availability-blocks/", { params }).then((r) => r.data),
  createAvailabilityBlock: (payload) =>
    api.post("/admin/availability-blocks/", payload).then((r) => r.data),
  deleteAvailabilityBlock: (id) =>
    api.delete(`/admin/availability-blocks/${id}/`),

  getCustomers: (params) =>
    api.get("/admin/customers/", { params }).then((r) => r.data),
  getCustomer: (id) => api.get(`/admin/customers/${id}/`).then((r) => r.data),
  updateCustomer: (id, payload) =>
    api.patch(`/admin/customers/${id}/`, payload).then((r) => r.data),

  getContactMessages: (params) =>
    api.get("/admin/contact-messages/", { params }).then((r) => r.data),
  updateContactMessage: (id, payload) =>
    api.patch(`/admin/contact-messages/${id}/`, payload).then((r) => r.data),
};
