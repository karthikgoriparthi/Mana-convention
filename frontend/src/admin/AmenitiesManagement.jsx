import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useSiteConfig } from "../context/SiteConfigContext";
import { paymentService } from "../services/paymentService";

export default function AmenitiesManagement() {
  const { businesses } = useSiteConfig();
  const [amenities, setAmenities] = useState([]);
  const [form, setForm] = useState({ name: "", description: "", business_category: "" });

  const loadAmenities = () => {
    paymentService.getAdminAmenities().then((r) => setAmenities(r.results || r));
  };

  useEffect(() => {
    loadAmenities();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    await paymentService.createAmenity({
      name: form.name,
      description: form.description,
      business_category: form.business_category ? Number(form.business_category) : null,
    });
    setForm({ name: "", description: "", business_category: "" });
    loadAmenities();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-navy-900">
          Amenities Management
        </h1>
        <p className="text-sm text-slate-500">
          Add or remove amenities showcased on the public website.
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-3"
      >
        <input
          required
          placeholder="Amenity Name *"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          placeholder="Short Description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
        />
        <div className="flex gap-2">
          <select
            value={form.business_category}
            onChange={(e) => setForm({ ...form, business_category: e.target.value })}
            className="flex-1 rounded-xl border border-slate-300 px-2 py-2 text-sm"
          >
            <option value="">All Businesses</option>
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-navy-900 text-gold-300 text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {amenities.map((am) => (
          <div
            key={am.id}
            className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 flex justify-between items-start"
          >
            <div>
              <span className="text-[11px] uppercase font-semibold text-gold-600">
                {am.business_name || "General"}
              </span>
              <h3 className="font-serif text-lg font-bold text-navy-900">{am.name}</h3>
              <p className="text-xs text-slate-600 mt-1">{am.description}</p>
            </div>
            <button
              onClick={async () => {
                await paymentService.deleteAmenity(am.id);
                loadAmenities();
              }}
              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
