import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Edit2, Plus, Trash2 } from "lucide-react";
import Modal from "../components/common/Modal";
import BookingManagement from "./BookingManagement";
import { useSiteConfig } from "../context/SiteConfigContext";
import { extractApiError, getMediaUrl } from "../services/api";
import { paymentService } from "../services/paymentService";

const EMPTY_HALL = {
  property: "",
  name: "",
  slug: "",
  capacity: 300,
  area_sqft: "",
  base_price: "50000.00",
  pricing_unit: "PER_EVENT",
  description: "",
  facilities_summary: "",
  event_types: "Wedding, Reception, Corporate Summit",
};

export default function ConventionHallAdmin() {
  const { businesses, properties, formatMoney } = useSiteConfig();
  const [tab, setTab] = useState("halls"); // halls | bookings
  const [halls, setHalls] = useState([]);
  const [adminProperties, setAdminProperties] = useState([]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState(EMPTY_HALL);
  const [imageFile, setImageFile] = useState(null);

  const propOptions = adminProperties.length ? adminProperties : properties;

  const loadHalls = () => {
    paymentService.getAdminHalls().then((r) => setHalls(r.results || r));
    paymentService
      .getAdminProperties()
      .then((r) => setAdminProperties(r.results || r))
      .catch(() => {});
  };

  useEffect(() => {
    loadHalls();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_HALL, property: propOptions[0]?.id || "" });
    setImageFile(null);
    setError("");
    setOpen(true);
  };

  const openEdit = (h) => {
    setEditingId(h.id);
    setForm({
      property: h.property || "",
      name: h.name || "",
      slug: h.slug || "",
      capacity: h.capacity || 300,
      area_sqft: h.area_sqft || "",
      base_price: h.base_price || "50000.00",
      pricing_unit: h.pricing_unit || "PER_EVENT",
      description: h.description || "",
      facilities_summary: h.facilities_summary || "",
      event_types: Array.isArray(h.event_types) ? h.event_types.join(", ") : "",
    });
    setImageFile(null);
    setError("");
    setOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    let biz = businesses.find((b) => b.slug === "convention-hall");
    if (!biz) {
      const list = await paymentService.getAdminBusinesses();
      biz = (list.results || list).find((b) => b.slug === "convention-hall");
    }
    const propId = form.property || propOptions[0]?.id;
    if (!biz || !propId) {
      setError("Please create a Property first under Properties.");
      return;
    }

    const fd = new FormData();
    fd.append("business_category", biz.id);
    fd.append("property", propId);
    fd.append("name", form.name);
    if (!editingId) {
      fd.append(
        "slug",
        form.slug || form.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
      );
      fd.append("is_active", "true");
    }
    fd.append("capacity", form.capacity);
    if (form.area_sqft) fd.append("area_sqft", form.area_sqft);
    fd.append("base_price", form.base_price);
    fd.append("pricing_unit", form.pricing_unit);
    fd.append("description", form.description);
    fd.append("facilities_summary", form.facilities_summary);
    fd.append(
      "event_types",
      JSON.stringify(
        form.event_types
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      )
    );
    if (imageFile) fd.append("featured_image", imageFile);

    try {
      if (editingId) {
        await paymentService.updateHall(editingId, fd);
      } else {
        await paymentService.createHall(fd);
      }
      setOpen(false);
      loadHalls();
    } catch (err) {
      setError(extractApiError(err, "Could not save hall."));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this hall?")) return;
    await paymentService.deleteHall(id);
    loadHalls();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-navy-900">
            Convention Hall
          </h1>
          <p className="text-sm text-slate-500">
            Manage banquet halls, photos, bookings, and hall payments.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setTab("halls")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border ${
              tab === "halls"
                ? "bg-navy-900 text-gold-300 border-navy-900"
                : "bg-white text-navy-900 border-slate-300"
            }`}
          >
            Halls ({halls.length})
          </button>
          <button
            onClick={() => setTab("bookings")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border ${
              tab === "bookings"
                ? "bg-navy-900 text-gold-300 border-navy-900"
                : "bg-white text-navy-900 border-slate-300"
            }`}
          >
            Hall Bookings
          </button>
          <Link
            to="/admin/payments?business=convention-hall"
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-navy-900 hover:bg-slate-50"
          >
            Hall Payments
          </Link>
          {tab === "halls" && (
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gold-500 text-navy-950 text-sm font-semibold"
            >
              <Plus className="w-4 h-4" /> Add Hall
            </button>
          )}
        </div>
      </div>

      {tab === "bookings" ? (
        <BookingManagement fixedBusinessSlug="convention-hall" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {halls.length === 0 ? (
            <div className="col-span-full bg-white rounded-2xl p-8 text-center border border-slate-200 text-slate-500">
              No convention halls added yet. Click &ldquo;Add Hall&rdquo; to create one.
            </div>
          ) : (
            halls.map((h) => (
              <div
                key={h.id}
                className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-200 flex flex-col justify-between"
              >
                {h.featured_image && (
                  <img
                    src={getMediaUrl(h.featured_image)}
                    alt={h.name}
                    className="w-full h-44 object-cover"
                  />
                )}
                <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-xs font-semibold uppercase text-gold-600">
                          {h.property_name}
                        </span>
                        <h3 className="font-serif text-xl font-bold text-navy-900">{h.name}</h3>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => openEdit(h)}
                          className="p-2 rounded-lg text-navy-800 hover:bg-slate-100"
                          title="Edit hall / upload photo"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(h.id)}
                          className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-slate-600 mt-2">{h.description}</p>
                    <p className="text-xs text-slate-500 mt-3">
                      Capacity: <strong>{h.capacity}</strong> • Price:{" "}
                      <strong>{formatMoney(h.base_price)}</strong> ({h.pricing_unit})
                    </p>
                  </div>
                  <div className="pt-2 border-t border-slate-100 text-right">
                    <button
                      onClick={() => openEdit(h)}
                      className="text-xs font-medium text-gold-600 hover:underline"
                    >
                      {h.featured_image ? "Change Photo / Edit" : "Upload Hall Photo"}
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title={editingId ? "Edit Convention Hall & Photo" : "Add Convention Hall"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && <div className="p-3 bg-rose-50 text-rose-700 text-sm rounded-xl">{error}</div>}
          <select
            value={form.property || propOptions[0]?.id || ""}
            onChange={(e) => setForm({ ...form, property: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            {propOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Hall Name *"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-3 gap-3">
            <input
              type="number"
              placeholder="Capacity"
              value={form.capacity}
              onChange={(e) => setForm({ ...form, capacity: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              step="0.01"
              placeholder="Base Price"
              value={form.base_price}
              onChange={(e) => setForm({ ...form, base_price: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={form.pricing_unit}
              onChange={(e) => setForm({ ...form, pricing_unit: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="PER_EVENT">Per Event</option>
              <option value="PER_DAY">Per Day</option>
              <option value="PER_HOUR">Per Hour</option>
            </select>
          </div>
          <input
            placeholder="Event Types (comma separated)"
            value={form.event_types}
            onChange={(e) => setForm({ ...form, event_types: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            placeholder="Facilities Summary"
            value={form.facilities_summary}
            onChange={(e) => setForm({ ...form, facilities_summary: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <textarea
            rows="3"
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Convention Hall Photograph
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
            {editingId ? "Update Hall" : "Save Hall"}
          </button>
        </form>
      </Modal>
    </div>
  );
}
