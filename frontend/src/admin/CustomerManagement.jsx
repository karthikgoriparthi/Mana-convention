import { useEffect, useState } from "react";
import { Search, UserCheck } from "lucide-react";
import LoadingSpinner from "../components/common/LoadingSpinner";
import Modal from "../components/common/Modal";
import StatusBadge from "../components/common/StatusBadge";
import { useSiteConfig } from "../context/SiteConfigContext";
import { bookingService } from "../services/bookingService";

export default function CustomerManagement() {
  const { formatMoney } = useSiteConfig();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [detail, setDetail] = useState(null);
  const [editForm, setEditForm] = useState(null);

  const loadCustomers = () => {
    setLoading(true);
    bookingService
      .getCustomers(search.trim() ? { search: search.trim() } : {})
      .then((res) => setCustomers(res.results || res))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const openCustomer = async (id) => {
    const data = await bookingService.getCustomer(id);
    setDetail(data);
    setEditForm({
      full_name: data.full_name,
      phone: data.phone,
      email: data.email || "",
      address: data.address || "",
      notes: data.notes || "",
      needs_merge_review: data.needs_merge_review,
    });
  };

  const handleSaveCustomer = async (e) => {
    e.preventDefault();
    await bookingService.updateCustomer(detail.id, editForm);
    setDetail(null);
    loadCustomers();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-navy-900">
          Customer Directory
        </h1>
        <p className="text-sm text-slate-500">
          Deduplicated customer profiles with business-wise booking and payment history.
        </p>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex gap-3">
        <input
          placeholder="Search customer by name, phone, email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && loadCustomers()}
          className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
        />
        <button
          onClick={loadCustomers}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-900 text-gold-300 text-sm font-semibold"
        >
          <Search className="w-4 h-4" /> Search
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading customers..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Contact</th>
                  <th className="px-5 py-3">Inquiries</th>
                  <th className="px-5 py-3">Bookings</th>
                  <th className="px-5 py-3">Total Paid</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-900">{c.full_name}</p>
                      {c.needs_merge_review && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">
                          Review Duplicate Match
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <p>{c.phone}</p>
                      <p className="text-slate-500">{c.email || "—"}</p>
                    </td>
                    <td className="px-5 py-3.5">{c.inquiries_count}</td>
                    <td className="px-5 py-3.5">{c.bookings_count}</td>
                    <td className="px-5 py-3.5 font-semibold text-emerald-700">
                      {formatMoney(c.total_paid)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => openCustomer(c.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-navy-900"
                      >
                        <UserCheck className="w-3.5 h-3.5" /> View Profile
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.full_name || "Customer Profile"}
        maxWidth="max-w-3xl"
      >
        {detail && editForm && (
          <div className="space-y-6">
            <form onSubmit={handleSaveCustomer} className="space-y-3 bg-slate-50 p-4 rounded-xl">
              <h4 className="text-xs font-bold uppercase text-slate-500">
                Edit Customer Information
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  value={editForm.full_name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, full_name: e.target.value })
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                />
                <input
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                />
                <input
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                />
              </div>
              <input
                placeholder="Address"
                value={editForm.address}
                onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-navy-900 text-gold-300 text-xs font-semibold"
              >
                Save Customer Info
              </button>
            </form>

            {/* Business-wise Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {Object.values(detail.business_history || {}).map((bh) => (
                <div
                  key={bh.business_name}
                  className="p-3 rounded-xl border border-slate-200 bg-white text-xs"
                >
                  <p className="font-semibold text-navy-900">{bh.business_name}</p>
                  <p className="text-slate-500 mt-1">Bookings: {bh.bookings_count}</p>
                  <p className="text-emerald-700 font-semibold">
                    Paid: {formatMoney(bh.total_paid)}
                  </p>
                </div>
              ))}
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">
                Booking History ({detail.bookings?.length || 0})
              </h4>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {detail.bookings?.map((b) => (
                  <div
                    key={b.id}
                    className="p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-semibold text-navy-900">
                        {b.booking_code} • {b.business_name}
                      </p>
                      <p className="text-slate-500">
                        {b.property_name} • {b.event_date || `${b.check_in_date} -> ${b.check_out_date}`}
                      </p>
                    </div>
                    <div className="text-right space-y-1">
                      <StatusBadge status={b.status} />
                      <p className="font-semibold">{formatMoney(b.total_amount)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">
                Payment History ({detail.payments?.length || 0})
              </h4>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {detail.payments?.map((p) => (
                  <div
                    key={p.id}
                    className="p-2.5 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <span>
                      {p.payment_date} • {p.business_name} • {p.payment_method} ({p.booking_code})
                    </span>
                    <span className="font-bold text-navy-900">{formatMoney(p.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
