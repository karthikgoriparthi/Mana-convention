import api from "./api";

export const publicService = {
  getWebsiteContent: () => api.get("/website-content/").then((r) => r.data),
  getBusinesses: () => api.get("/businesses/").then((r) => r.data),
  getProperties: (params) => api.get("/properties/", { params }).then((r) => r.data),
  getPropertyDetails: (slugOrId) =>
    api.get(`/properties/${slugOrId}/details/`).then((r) => r.data),
  getHalls: (params) => api.get("/halls/", { params }).then((r) => r.data),
  getResorts: () => api.get("/resorts/").then((r) => r.data),
  getRoomCategories: (params) =>
    api.get("/room-categories/", { params }).then((r) => r.data),
  getRooms: (params) => api.get("/rooms/", { params }).then((r) => r.data),
  getGallery: (params) => api.get("/gallery/", { params }).then((r) => r.data),
  getAmenities: (params) => api.get("/amenities/", { params }).then((r) => r.data),
  getTestimonials: () => api.get("/testimonials/").then((r) => r.data),
  checkAvailability: (params) =>
    api.get("/availability/", { params }).then((r) => r.data),
  submitInquiry: (payload) => api.post("/inquiries/", payload).then((r) => r.data),
  submitContact: (payload) => api.post("/contact/", payload).then((r) => r.data),
};
