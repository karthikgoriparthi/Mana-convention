import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Edit2, Plus, Trash2 } from "lucide-react";
import Modal from "../components/common/Modal";
import BookingManagement from "./BookingManagement";
import { useSiteConfig } from "../context/SiteConfigContext";
import { extractApiError, getMediaUrl } from "../services/api";
import { paymentService } from "../services/paymentService";

const EMPTY_CAT = {
  business_slug: "rooms",
  property: "",
  name: "",
  base_price_per_night: "5000.00",
  total_rooms: 5,
  max_adults: 2,
  max_children: 1,
  description: "",
  facilities_summary: "",
};

export default function RoomsAdmin() {
  const { businesses, properties, formatMoney } = useSiteConfig();
  const [tab, setTab] = useState("inventory"); // inventory | bookings
  const [categories, setCategories] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [adminProperties, setAdminProperties] = useState([]);
  const [catOpen, setCatOpen] = useState(false);
  const [editingCatId, setEditingCatId] = useState(null);
  const [catImageFile, setCatImageFile] = useState(null);
  const [roomOpen, setRoomOpen] = useState(false);
  const [error, setError] = useState("");

  const [catForm, setCatForm] = useState(EMPTY_CAT);

  const [roomForm, setRoomForm] = useState({
    room_category: "",
    property: "",
    room_number: "",
    floor: "",
    status: "AVAILABLE",
  });

  const propOptions = adminProperties.length ? adminProperties : properties;

  const loadData = () => {
    paymentService
      .getAdminRoomCategories({ business_category__slug: "rooms" })
      .then((r) => setCategories(r.results || r));
    paymentService.getAdminRooms().then((r) => setRooms(r.results || r));
    paymentService
      .getAdminProperties()
      .then((r) => setAdminProperties(r.results || r))
      .catch(() => {});
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateCat = () => {
    setEditingCatId(null);
    setCatForm({ ...EMPTY_CAT, property: propOptions[0]?.id || "" });
    setCatImageFile(null);
    setError("");
    setCatOpen(true);
  };

  const openEditCat = (c) => {
    setEditingCatId(c.id);
    setCatForm({
      business_slug: c.business_slug || "rooms",
      property: c.property || "",
      name: c.name || "",
      base_price_per_night: c.base_price_per_night || "5000.00",
      total_rooms: c.total_rooms || 1,
      max_adults: c.max_adults || 2,
      max_children: c.max_children || 1,
      description: c.description || "",
      facilities_summary: c.facilities_summary || "",
    });
    setCatImageFile(null);
    setError("");
    setCatOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    setError("");
    let biz = businesses.find((b) => b.slug === catForm.business_slug);
    if (!biz) {
      const list = await paymentService.getAdminBusinesses();
      biz = (list.results || list).find((b) => b.slug === catForm.business_slug);
    }
    const propId = catForm.property || propOptions[0]?.id;
    if (!biz || !propId) {
      setError("Please create a Property first under Properties.");
      return;
    }

    const fd = new FormData();
    fd.append("business_category", biz.id);
    fd.append("property", propId);
    fd.append("name", catForm.name);
    if (!editingCatId) {
      fd.append(
        "slug",
        catForm.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
      );
      fd.append("is_active", "true");
    }
    fd.append("base_price_per_night", catForm.base_price_per_night);
    fd.append("total_rooms", catForm.total_rooms);
    fd.append("max_adults", catForm.max_adults);
    fd.append("max_children", catForm.max_children);
    fd.append("description", catForm.description);
    fd.append("facilities_summary", catForm.facilities_summary);
    if (catImageFile) {
      fd.append("featured_image", catImageFile);
    }
    try {
      if (editingCatId) {
        await paymentService.updateRoomCategory(editingCatId, fd);
      } else {
        await paymentService.createRoomCategory(fd);
      }
      setCatOpen(false);
      loadData();
    } catch (err) {
      setError(extractApiError(err, "Failed to save room category."));
    }
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    setError("");
    const selectedCat = categories.find(
      (c) => String(c.id) === String(roomForm.room_category)
    );
    try {
      await paymentService.createRoom({
        ...roomForm,
        room_category: Number(roomForm.room_category),
        property: selectedCat?.property || Number(propOptions[0]?.id),
      });
      setRoomOpen(false);
      loadData();
    } catch (err) {
      setError(extractApiError(err, "Failed to create room."));
    }
  };

  const handleRoomStatus = async (room, newStatus) => {
    await paymentService.updateRoom(room.id, { status: newStatus });
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-navy-900">
            Rooms &amp; Accommodation
          </h1>
          <p className="text-sm text-slate-500">
            Manage room categories, photos, room units, bookings, and room payments.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setTab("inventory")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border ${
              tab === "inventory"
                ? "bg-navy-900 text-gold-300 border-navy-900"
                : "bg-white text-navy-900 border-slate-300"
            }`}
          >
            Rooms &amp; Categories
          </button>
          <button
            onClick={() => setTab("bookings")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border ${
              tab === "bookings"
                ? "bg-navy-900 text-gold-300 border-navy-900"
                : "bg-white text-navy-900 border-slate-300"
            }`}
          >
            Room Bookings
          </button>
          <Link
            to="/admin/payments?business=rooms"
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-navy-900 hover:bg-slate-50"
          >
            Rooms Payments
          </Link>
        </div>
      </div>

      {tab === "bookings" ? (
        <BookingManagement fixedBusinessSlug="rooms" />
      ) : (
        <div className="space-y-8">
          <div className="flex flex-wrap gap-2">
            <button
              onClick={openCreateCat}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 text-gold-300 text-sm font-semibold"
            >
              <Plus className="w-4 h-4" /> Add Room Category
            </button>
            <button
              onClick={() => {
                setRoomForm((p) => ({
                  ...p,
                  room_category: categories[0]?.id || "",
                }));
                setRoomOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gold-500 text-navy-950 text-sm font-semibold"
            >
              <Plus className="w-4 h-4" /> Add Individual Room
            </button>
          </div>

          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {categories.length === 0 ? (
              <div className="col-span-full bg-white rounded-2xl p-8 text-center border border-slate-200 text-slate-500">
                No room categories added yet. Click &ldquo;Add Room Category&rdquo; to get started.
              </div>
            ) : (
              categories.map((c) => (
                <div
                  key={c.id}
                  className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-200 flex flex-col justify-between"
                >
                  {c.featured_image && (
                    <img
                      src={getMediaUrl(c.featured_image)}
                      alt={c.name}
                      className="w-full h-40 object-cover"
                    />
                  )}
                  <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[11px] uppercase font-semibold text-gold-600">
                            {c.property_name}
                          </span>
                          <h3 className="font-serif text-xl font-bold text-navy-900">{c.name}</h3>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => openEditCat(c)}
                            className="p-1.5 text-navy-800 hover:bg-slate-100 rounded-lg"
                            title="Edit room category / upload photo"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={async () => {
                              await paymentService.deleteRoomCategory(c.id);
                              loadData();
                            }}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{c.description}</p>
                    </div>
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                      <p className="text-xs font-semibold text-navy-900">
                        {formatMoney(c.base_price_per_night)}/night • {c.active_rooms_count} room(s)
                      </p>
                      <button
                        onClick={() => openEditCat(c)}
                        className="text-xs font-medium text-gold-600 hover:underline"
                      >
                        {c.featured_image ? "Change Photo" : "Upload Photo"}
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </section>

          <section className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="font-serif text-xl font-semibold text-navy-900">
                Individual Room Units
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Room #</th>
                    <th className="px-5 py-3">Category</th>
                    <th className="px-5 py-3">Property</th>
                    <th className="px-5 py-3">Floor</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rooms.map((r) => (
                    <tr key={r.id}>
                      <td className="px-5 py-3 font-mono font-bold text-navy-900">
                        {r.room_number}
                      </td>
                      <td className="px-5 py-3">{r.category_name}</td>
                      <td className="px-5 py-3">{r.property_name}</td>
                      <td className="px-5 py-3">{r.floor || "—"}</td>
                      <td className="px-5 py-3">
                        <select
                          value={r.status}
                          onChange={(e) => handleRoomStatus(r, e.target.value)}
                          className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs bg-white"
                        >
                          <option value="AVAILABLE">Available</option>
                          <option value="MAINTENANCE">Maintenance</option>
                          <option value="INACTIVE">Inactive</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      <Modal
        isOpen={catOpen}
        onClose={() => setCatOpen(false)}
        title={editingCatId ? "Edit Room Category & Upload Photo" : "Add Room Category"}
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          {error && <div className="p-3 bg-rose-50 text-rose-700 text-sm rounded-xl">{error}</div>}
          <select
            value={catForm.property || propOptions[0]?.id || ""}
            onChange={(e) => setCatForm({ ...catForm, property: e.target.value })}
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
            placeholder="Category Name (e.g., Deluxe Room) *"
            value={catForm.name}
            onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              step="0.01"
              placeholder="Price per Night"
              value={catForm.base_price_per_night}
              onChange={(e) =>
                setCatForm({ ...catForm, base_price_per_night: e.target.value })
              }
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              min="1"
              placeholder="Total Rooms"
              value={catForm.total_rooms}
              onChange={(e) => setCatForm({ ...catForm, total_rooms: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <textarea
            rows="2"
            placeholder="Description"
            value={catForm.description}
            onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            placeholder="Facilities Summary"
            value={catForm.facilities_summary}
            onChange={(e) =>
              setCatForm({ ...catForm, facilities_summary: e.target.value })
            }
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Room Category Photograph
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setCatImageFile(e.target.files[0])}
              className="text-xs"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-full bg-navy-900 text-gold-300 text-sm font-semibold"
          >
            {editingCatId ? "Update Room Category" : "Save Room Category"}
          </button>
        </form>
      </Modal>

      <Modal isOpen={roomOpen} onClose={() => setRoomOpen(false)} title="Add Individual Room">
        <form onSubmit={handleCreateRoom} className="space-y-4">
          {error && <div className="p-3 bg-rose-50 text-rose-700 text-sm rounded-xl">{error}</div>}
          <select
            required
            value={roomForm.room_category}
            onChange={(e) => setRoomForm({ ...roomForm, room_category: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.property_name})
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              placeholder="Room Number (e.g., 401)"
              value={roomForm.room_number}
              onChange={(e) => setRoomForm({ ...roomForm, room_number: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              placeholder="Floor (e.g., 4th Floor)"
              value={roomForm.floor}
              onChange={(e) => setRoomForm({ ...roomForm, floor: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-full bg-navy-900 text-gold-300 text-sm font-semibold"
          >
            Save Room Unit
          </button>
        </form>
      </Modal>
    </div>
  );
}
