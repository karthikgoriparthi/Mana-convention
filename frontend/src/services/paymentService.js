import api from "./api";

export const paymentService = {
  getPayments: (params) =>
    api.get("/admin/payments/", { params }).then((r) => r.data),
  createPayment: (payload) =>
    api.post("/admin/payments/", payload).then((r) => r.data),
  updatePayment: (id, payload) =>
    api.patch(`/admin/payments/${id}/`, payload).then((r) => r.data),
  getPaymentSummary: (params) =>
    api.get("/admin/payments/summary/", { params }).then((r) => r.data),
  getReports: (params) =>
    api.get("/admin/reports/", { params }).then((r) => r.data),
  exportPaymentsCsv: (params) =>
    api
      .get("/admin/payments/export/", { params, responseType: "blob" })
      .then((r) => r.data),

  // Admin Property, Business & Content management helpers
  getAdminBusinesses: () =>
    api.get("/admin/businesses/").then((r) => r.data),
  updateBusiness: (id, formData) =>
    api
      .patch(`/admin/businesses/${id}/`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data),

  getAdminProperties: (params) =>
    api.get("/admin/properties/", { params }).then((r) => r.data),
  createProperty: (formData) =>
    api
      .post("/admin/properties/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data),
  updateProperty: (id, formData) =>
    api
      .patch(`/admin/properties/${id}/`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data),
  deleteProperty: (id) => api.delete(`/admin/properties/${id}/`),

  getAdminHalls: (params) =>
    api.get("/admin/halls/", { params }).then((r) => r.data),
  createHall: (formData) =>
    api
      .post("/admin/halls/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data),
  updateHall: (id, formData) =>
    api
      .patch(`/admin/halls/${id}/`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data),
  deleteHall: (id) => api.delete(`/admin/halls/${id}/`),

  getAdminRoomCategories: (params) =>
    api.get("/admin/room-categories/", { params }).then((r) => r.data),
  createRoomCategory: (formData) =>
    api
      .post("/admin/room-categories/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data),
  updateRoomCategory: (id, formData) =>
    api
      .patch(`/admin/room-categories/${id}/`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data),
  deleteRoomCategory: (id) => api.delete(`/admin/room-categories/${id}/`),

  getAdminRooms: (params) =>
    api.get("/admin/rooms/", { params }).then((r) => r.data),
  createRoom: (payload) =>
    api.post("/admin/rooms/", payload).then((r) => r.data),
  updateRoom: (id, payload) =>
    api.patch(`/admin/rooms/${id}/`, payload).then((r) => r.data),
  deleteRoom: (id) => api.delete(`/admin/rooms/${id}/`),

  getAdminFacilities: (params) =>
    api.get("/admin/facilities/", { params }).then((r) => r.data),
  createFacility: (payload) =>
    api.post("/admin/facilities/", payload).then((r) => r.data),
  deleteFacility: (id) => api.delete(`/admin/facilities/${id}/`),

  getAdminGallery: (params) =>
    api.get("/admin/gallery/", { params }).then((r) => r.data),
  uploadGalleryImage: (formData) =>
    api
      .post("/admin/gallery/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data),
  deleteGalleryImage: (id) => api.delete(`/admin/gallery/${id}/`),

  getAdminAmenities: (params) =>
    api.get("/admin/amenities/", { params }).then((r) => r.data),
  createAmenity: (payload) =>
    api.post("/admin/amenities/", payload).then((r) => r.data),
  deleteAmenity: (id) => api.delete(`/admin/amenities/${id}/`),

  getAdminTestimonials: (params) =>
    api.get("/admin/testimonials/", { params }).then((r) => r.data),
  createTestimonial: (payload) =>
    api.post("/admin/testimonials/", payload).then((r) => r.data),
  deleteTestimonial: (id) => api.delete(`/admin/testimonials/${id}/`),

  getAdminWebsiteContent: () =>
    api.get("/admin/website-content/").then((r) => r.data),
  updateAdminWebsiteContent: (formData) =>
    api
      .patch("/admin/website-content/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data),
};
