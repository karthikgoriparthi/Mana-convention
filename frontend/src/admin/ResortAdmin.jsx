import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import Modal from "../components/common/Modal";
import BookingManagement from "./BookingManagement";
import { useSiteConfig } from "../context/SiteConfigContext";
import { extractApiError, getMediaUrl } from "../services/api";
import { paymentService } from "../services/paymentService";

export default function ResortAdmin() {
  const { businesses, properties, formatMoney } = useSiteConfig();
  const [tab, setTab] = useState("inventory"); // inventory | bookings
  const [facilities, setFacilities] = useState([]);
  const [accommodations, setAccommodations] = useState([]);
  const [adminProperties, setAdminProperties] = useState([]);
  const [resortBiz, setResortBiz] = useState(null);

  const [facModal, setFacModal] = useState(false);
  const [villaModal, setVillaModal] = useState(false);
  const [error, setError] = useState("");

  const [facForm, setFacForm] = useState({
    property: "",
    name: "",
    category_tag: "POOL",
    description: "",
  });

  const [villaForm, setVillaForm] = useState({
    property: "",
    name: "",
    base_price_per_night: "12000.00",
    total_rooms: 3,
    description: "",
  });
  const [villaFile, setVillaFile] = useState(null);

  const propOptions = adminProperties.length ? adminProperties : properties;

  const loadResort = async () => {
    let biz = businesses.find((b) => b.slug === "resort") || resortBiz;
    if (!biz) {
      try {
        const list = await paymentService.getAdminBusinesses();
        biz = (list.results || list).find((b) => b.slug === "resort");
      } catch {
        // ignore
      }
    }
    setResortBiz(biz || null);
    paymentService
      .getAdminProperties()
      .then((r) => setAdminProperties(r.results || r))
      .catch(() => {});

    if (biz) {
      paymentService
        .getAdminFacilities({ business_category: biz.id })
        .then((r) => setFacilities(r.results || r));
    }
    paymentService
      .getAdminRoomCategories({ business_category__slug: "resort" })
      .then((r) => setAccommodations(r.results || r));
  };

  useEffect(() => {
    loadResort();
  }, [businesses.length]);

  const handleAddFacility = async (e) => {
    e.preventDefault();
    setError("");
    const propId = facForm.property || propOptions[0]?.id;
    if (!resortBiz || !propId) {
      setError("Please create a Property first under Properties.");
      return;
    }
    try {
      await paymentService.createFacility({
        ...facForm,
        business_category: resortBiz.id,
        property: Number(propId),
        is_active: true,
      });
      setFacModal(false);
      setFacForm({ property: "", name: "", category_tag: "POOL", description: "" });
      loadResort();
    } catch (err) {
      setError(extractApiError(err, "Could not add resort facility."));
    }
  };

  const handleAddVilla = async (e) => {
    e.preventDefault();
    setError("");
    const propId = villaForm.property || propOptions[0]?.id;
    if (!resortBiz || !propId) {
      setError("Please create a Property first under Properties.");
      return;
    }
    const fd = new FormData();
    fd.append("business_category", resortBiz.id);
    fd.append("property", propId);
    fd.append("name", villaForm.name);
    fd.append("slug", villaForm.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""));
    fd.append("base_price_per_night", villaForm.base_price_per_night);
    fd.append("total_rooms", villaForm.total_rooms);
    fd.append("description", villaForm.description);
    fd.append("is_active", "true");
    if (villaFile) fd.append("featured_image", villaFile);

    try {
      await paymentService.createRoomCategory(fd);
      setVillaModal(false);
      setVillaFile(null);
      loadResort();
    } catch (err) {
      setError(extractApiError(err, "Could not add resort accommodation."));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-navy-900">
            Resort
          </h1>
          <p className="text-sm text-slate-500">
            Manage resort facilities, villas, bookings, and resort payments.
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
            Facilities &amp; Villas
          </button>
          <button
            onClick={() => setTab("bookings")}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border ${
              tab === "bookings"
                ? "bg-navy-900 text-gold-300 border-navy-900"
                : "bg-white text-navy-900 border-slate-300"
            }`}
          >
            Resort Bookings
          </button>
          <Link
            to="/admin/payments?business=resort"
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-navy-900 hover:bg-slate-50"
          >
            Resort Payments
          </Link>
        </div>
      </div>

      {tab === "bookings" ? (
        <BookingManagement fixedBusinessSlug="resort" />
      ) : (
        <div className="space-y-8">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-navy-900">
                Resort Facilities &amp; Activities
              </h2>
              <button
                onClick={() => {
                  setError("");
                  setFacModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 text-gold-300 text-xs font-semibold"
              >
                <Plus className="w-4 h-4" /> Add Facility
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {facilities.length === 0 ? (
                <div className="col-span-full bg-white rounded-2xl p-6 text-center border border-slate-200 text-sm text-slate-500">
                  No resort facilities added yet.
                </div>
              ) : (
                facilities.map((f) => (
                  <div
                    key={f.id}
                    className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 flex justify-between items-start"
                  >
                    <div>
                      <span className="text-[11px] uppercase font-semibold text-gold-600">
                        {f.category_tag} • {f.property_name}
                      </span>
                      <h3 className="font-serif text-lg font-bold text-navy-900 mt-0.5">
                        {f.name}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1">{f.description}</p>
                    </div>
                    <button
                      onClick={async () => {
                        await paymentService.deleteFacility(f.id);
                        loadResort();
                      }}
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-navy-900">
                Resort Accommodations &amp; Villas
              </h2>
              <button
                onClick={() => {
                  setError("");
                  setVillaModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gold-500 text-navy-950 text-xs font-semibold"
              >
                <Plus className="w-4 h-4" /> Add Resort Villa / Stay
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {accommodations.length === 0 ? (
                <div className="col-span-full bg-white rounded-2xl p-6 text-center border border-slate-200 text-sm text-slate-500">
                  No resort villas or accommodations added yet.
                </div>
              ) : (
                accommodations.map((a) => (
                  <div
                    key={a.id}
                    className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-200 flex"
                  >
                    {a.featured_image && (
                      <img
                        src={getMediaUrl(a.featured_image)}
                        alt={a.name}
                        className="w-32 object-cover"
                      />
                    )}
                    <div className="p-5 flex-1 flex justify-between items-start">
                      <div>
                        <span className="text-xs text-gold-600 font-semibold uppercase">
                          {a.property_name}
                        </span>
                        <h3 className="font-serif text-xl font-bold text-navy-900">{a.name}</h3>
                        <p className="text-xs text-slate-600 mt-1">{a.description}</p>
                        <p className="text-sm font-semibold text-navy-900 mt-3">
                          {formatMoney(a.base_price_per_night)} / night • {a.active_rooms_count} units
                        </p>
                      </div>
                      <button
                        onClick={async () => {
                          await paymentService.deleteRoomCategory(a.id);
                          loadResort();
                        }}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      <Modal isOpen={facModal} onClose={() => setFacModal(false)} title="Add Resort Facility">
        <form onSubmit={handleAddFacility} className="space-y-4">
          {error && <div className="p-3 bg-rose-50 text-rose-700 text-sm rounded-xl">{error}</div>}
          <select
            value={facForm.property || propOptions[0]?.id || ""}
            onChange={(e) => setFacForm({ ...facForm, property: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            {propOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            value={facForm.category_tag}
            onChange={(e) => setFacForm({ ...facForm, category_tag: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="POOL">Swimming Pool</option>
            <option value="RESTAURANT">Restaurant &amp; Dining</option>
            <option value="EVENT_SPACE">Event Space</option>
            <option value="ACTIVITY">Activity &amp; Recreation</option>
          </select>
          <input
            required
            placeholder="Facility Name *"
            value={facForm.name}
            onChange={(e) => setFacForm({ ...facForm, name: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <textarea
            rows="3"
            placeholder="Description"
            value={facForm.description}
            onChange={(e) => setFacForm({ ...facForm, description: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-full bg-navy-900 text-gold-300 text-sm font-semibold"
          >
            Save Resort Facility
          </button>
        </form>
      </Modal>

      <Modal isOpen={villaModal} onClose={() => setVillaModal(false)} title="Add Resort Villa / Stay">
        <form onSubmit={handleAddVilla} className="space-y-4">
          {error && <div className="p-3 bg-rose-50 text-rose-700 text-sm rounded-xl">{error}</div>}
          <select
            value={villaForm.property || propOptions[0]?.id || ""}
            onChange={(e) => setVillaForm({ ...villaForm, property: e.target.value })}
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
            placeholder="Villa / Cottage Name *"
            value={villaForm.name}
            onChange={(e) => setVillaForm({ ...villaForm, name: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              step="0.01"
              placeholder="Price per Night"
              value={villaForm.base_price_per_night}
              onChange={(e) =>
                setVillaForm({ ...villaForm, base_price_per_night: e.target.value })
              }
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="number"
              min="1"
              placeholder="Units"
              value={villaForm.total_rooms}
              onChange={(e) => setVillaForm({ ...villaForm, total_rooms: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <textarea
            rows="2"
            placeholder="Description"
            value={villaForm.description}
            onChange={(e) => setVillaForm({ ...villaForm, description: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setVillaFile(e.target.files[0])}
            className="text-xs"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-full bg-navy-900 text-gold-300 text-sm font-semibold"
          >
            Save Resort Villa
          </button>
        </form>
      </Modal>
    </div>
  );
}
