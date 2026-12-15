import { useEffect, useState } from "react";
import { CalendarDays, Edit2, MapPin, Plus, Trash2 } from "lucide-react";
import Modal from "../components/common/Modal";
import StatusBadge from "../components/common/StatusBadge";
import BookingDetails from "./BookingDetails";
import { useSiteConfig } from "../context/SiteConfigContext";
import { extractApiError, getMediaUrl } from "../services/api";
import { bookingService } from "../services/bookingService";
import { paymentService } from "../services/paymentService";

const EMPTY_FORM = {
  name: "",
  address: "",
  city: "",
  state: "",
  postal_code: "",
  phone: "",
  email: "",
  google_maps_link: "",
  google_maps_embed_url: "",
  description: "",
  business_ids: [],
};

export default function PropertyManagement() {
  const { businesses, reloadConfig, formatMoney } = useSiteConfig();
  const [properties, setProperties] = useState([]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);

  const [selectedProperty, setSelectedProperty] = useState(null);
  const [propertyBookings, setPropertyBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [activeBookingId, setActiveBookingId] = useState(null);

  const loadProps = () => {
    paymentService.getAdminProperties().then((r) => setProperties(r.results || r));
  };

  const openPropertyDetails = (prop) => {
    setSelectedProperty(prop);
    setLoadingBookings(true);
    bookingService
      .getBookings({ property: prop.id })
      .then((r) => setPropertyBookings(r.results || r))
      .finally(() => setLoadingBookings(false));
  };

  const toggleActive = async (prop) => {
    const fd = new FormData();
    fd.append("is_active", prop.is_active ? "false" : "true");
    await paymentService.updateProperty(prop.id, fd);
    loadProps();
    reloadConfig();
  };

  useEffect(() => {
    loadProps();
  }, []);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setImageFile(null);
    setError("");
    setOpen(true);
  };

  const openEditModal = (p) => {
    setEditingId(p.id);
    setForm({
      name: p.name || "",
      address: p.address || "",
      city: p.city || "",
      state: p.state || "",
      postal_code: p.postal_code || "",
      phone: p.phone || "",
      email: p.email || "",
      google_maps_link: p.google_maps_link || "",
      google_maps_embed_url: p.google_maps_embed_url || "",
      description: p.description || "",
      business_ids: p.property_businesses?.map((pb) => pb.business_category) || [],
    });
    setImageFile(null);
    setError("");
    setOpen(true);
  };

  const toggleBiz = (id) => {
    setForm((prev) => ({
      ...prev,
      business_ids: prev.business_ids.includes(id)
        ? prev.business_ids.filter((x) => x !== id)
        : [...prev.business_ids, id],
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    const fd = new FormData();
    fd.append("name", form.name);
    if (!editingId) {
      fd.append(
        "slug",
        form.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
      );
    }
    fd.append("address", form.address);
    fd.append("city", form.city);
    fd.append("state", form.state);
    fd.append("postal_code", form.postal_code);
    fd.append("phone", form.phone);
    fd.append("email", form.email);
    fd.append("google_maps_link", form.google_maps_link);
    fd.append("google_maps_embed_url", form.google_maps_embed_url);
    fd.append("description", form.description);
    fd.append("business_ids", JSON.stringify(form.business_ids));
    fd.append("is_active", "true");
    if (imageFile) {
      fd.append("featured_image", imageFile);
    }

    try {
      if (editingId) {
        await paymentService.updateProperty(editingId, fd);
      } else {
        await paymentService.createProperty(fd);
      }
      setOpen(false);
      loadProps();
      reloadConfig();
    } catch (err) {
      setError(extractApiError(err, "Could not save property."));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-navy-900">
            Properties &amp; Locations
          </h1>
          <p className="text-sm text-slate-500">
            Manage properties, upload property photos, and assign businesses without duplicating business records.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 text-gold-300 text-sm font-semibold"
        >
          <Plus className="w-4 h-4" /> Add Property
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {properties.map((p) => (
          <div
            key={p.id}
            className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-200 flex flex-col"
          >
            {p.featured_image && (
              <img
                src={getMediaUrl(p.featured_image)}
                alt={p.name}
                className="w-full h-44 object-cover"
              />
            )}
            <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs uppercase font-semibold text-gold-600">
                        <MapPin className="w-3.5 h-3.5" /> {p.city}, {p.state}
                      </span>
                      <button
                        onClick={() => toggleActive(p)}
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          p.is_active
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                        title="Click to toggle public visibility"
                      >
                        {p.is_active ? "Active (Public)" : "Hidden — Click to Activate"}
                      </button>
                    </div>
                    <h3 className="font-serif text-2xl font-bold text-navy-900 mt-0.5">
                      {p.name}
                    </h3>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => openEditModal(p)}
                      className="p-1.5 text-navy-800 hover:bg-slate-100 rounded-lg"
                      title="Edit property / upload photo"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={async () => {
                        if (!window.confirm(`Delete ${p.name}?`)) return;
                        await paymentService.deleteProperty(p.id);
                        loadProps();
                        reloadConfig();
                      }}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-slate-600">{p.address}</p>
                <p className="text-xs text-slate-500">
                  {p.phone} • {p.email}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {p.property_businesses?.map((pb) => (
                    <span
                      key={pb.id}
                      className="px-2.5 py-0.5 rounded-full text-xs bg-navy-900 text-gold-300"
                    >
                      {pb.business_name}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  onClick={() => openPropertyDetails(p)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 hover:text-gold-600"
                >
                  <CalendarDays className="w-3.5 h-3.5 text-gold-500" />
                  View Property Details &amp; Bookings
                </button>
                <button
                  onClick={() => openEditModal(p)}
                  className="text-xs font-medium text-gold-600 hover:underline"
                >
                  {p.featured_image ? "Change Photo" : "Upload Photo"}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Property Details & Bookings Modal */}
      <Modal
        isOpen={Boolean(selectedProperty)}
        onClose={() => setSelectedProperty(null)}
        title={selectedProperty ? `${selectedProperty.name} — Details & Bookings` : ""}
        maxWidth="max-w-3xl"
      >
        {selectedProperty && (
          <div className="space-y-5">
            <div className="bg-slate-50 rounded-xl p-4 text-sm space-y-1">
              <p className="font-semibold text-navy-900">
                {selectedProperty.address}, {selectedProperty.city}, {selectedProperty.state}
              </p>
              <p className="text-xs text-slate-600">
                Phone: {selectedProperty.phone} • Email: {selectedProperty.email}
              </p>
              {selectedProperty.description && (
                <p className="text-xs text-slate-600 pt-1">{selectedProperty.description}</p>
              )}
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Bookings at {selectedProperty.name} ({propertyBookings.length})
              </h4>
              {loadingBookings ? (
                <p className="text-xs text-slate-500">Loading bookings...</p>
              ) : propertyBookings.length === 0 ? (
                <p className="text-sm text-slate-500 italic">
                  No bookings recorded for this property yet.
                </p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {propertyBookings.map((bk) => (
                    <button
                      key={bk.id}
                      onClick={() => setActiveBookingId(bk.id)}
                      className="w-full text-left p-3 rounded-xl border border-slate-200 hover:bg-ivory-100 flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-mono font-bold text-navy-900">
                          {bk.booking_code} • {bk.business_name}
                        </p>
                        <p className="text-slate-600">
                          {bk.customer_name} ({bk.customer_phone}) •{" "}
                          {bk.event_date || `${bk.check_in_date} -> ${bk.check_out_date}`}
                        </p>
                      </div>
                      <div className="text-right space-y-1">
                        <StatusBadge status={bk.status} />
                        <p className="font-semibold text-navy-900">
                          {formatMoney(bk.total_amount)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {activeBookingId && (
        <BookingDetails
          bookingId={activeBookingId}
          onClose={() => setActiveBookingId(null)}
          onUpdated={() => selectedProperty && openPropertyDetails(selectedProperty)}
        />
      )}

      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title={editingId ? "Edit Property & Upload Photo" : "Add Property / Location"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && <div className="p-3 bg-rose-50 text-rose-700 text-sm rounded-xl">{error}</div>}
          <input
            required
            placeholder="Property Name *"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <textarea
            required
            rows="2"
            placeholder="Full Street Address *"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-3 gap-3">
            <input
              required
              placeholder="City *"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              placeholder="State"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              placeholder="Postal Code"
              value={form.postal_code}
              onChange={(e) => setForm({ ...form, postal_code: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              placeholder="Phone *"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              required
              type="email"
              placeholder="Email *"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <textarea
            rows="2"
            placeholder="Property Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <div>
            <p className="text-xs font-semibold uppercase text-slate-600 mb-2">
              Assign Businesses Operating Here:
            </p>
            <div className="flex flex-wrap gap-3">
              {businesses.map((b) => (
                <label key={b.id} className="inline-flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={form.business_ids.includes(b.id)}
                    onChange={() => toggleBiz(b.id)}
                  />
                  {b.name}
                </label>
              ))}
            </div>
          </div>
          <input
            placeholder="Google Maps Link (optional)"
            value={form.google_maps_link}
            onChange={(e) => setForm({ ...form, google_maps_link: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Property Featured Photograph
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImageFile(e.target.files[0])}
              className="text-xs"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-full bg-navy-900 text-gold-300 text-sm font-semibold"
          >
            {editingId ? "Update Property" : "Save Property"}
          </button>
        </form>
      </Modal>
    </div>
  );
}
