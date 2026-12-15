import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Download, Plus } from "lucide-react";
import LoadingSpinner from "../components/common/LoadingSpinner";
import Modal from "../components/common/Modal";
import StatusBadge from "../components/common/StatusBadge";
import { useSiteConfig } from "../context/SiteConfigContext";
import { extractApiError } from "../services/api";
import { bookingService } from "../services/bookingService";
import { paymentService } from "../services/paymentService";

const BUSINESS_TABS = [
  { slug: "convention-hall", label: "Convention Hall Payments" },
  { slug: "resort", label: "Resort Payments" },
  { slug: "rooms", label: "Rooms Payments" },
];

export default function PaymentManagement() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialBiz = searchParams.get("business") || "convention-hall";
  const [activeBusiness, setActiveBusiness] = useState(initialBiz);

  useEffect(() => {
    const paramBiz = searchParams.get("business");
    if (paramBiz && paramBiz !== activeBusiness) {
      setActiveBusiness(paramBiz);
    }
  }, [searchParams]);

  const { formatMoney } = useSiteConfig();
  const [summary, setSummary] = useState(null);
  const [payments, setPayments] = useState([]);
  const [bookingsForBusiness, setBookingsForBusiness] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [error, setError] = useState("");

  // Record payment modal
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    booking: "",
    amount: "",
    payment_date: new Date().toISOString().slice(0, 10),
    payment_method: "UPI",
    transaction_reference: "",
    status: "SUCCESSFUL",
    notes: "",
  });

  const loadData = () => {
    setLoading(true);
    const params = {
      business_category__slug: activeBusiness,
      ...(startDate ? { start_date: startDate } : {}),
      ...(endDate ? { end_date: endDate } : {}),
    };
    Promise.all([
      paymentService.getPaymentSummary({
        business: activeBusiness,
        ...(startDate ? { start_date: startDate } : {}),
        ...(endDate ? { end_date: endDate } : {}),
      }),
      paymentService.getPayments(params),
      bookingService.getBookings({ business_category__slug: activeBusiness }),
    ])
      .then(([sumRes, payRes, bkRes]) => {
        setSummary(sumRes.businesses?.[activeBusiness] || null);
        setPayments(payRes.results || payRes);
        setBookingsForBusiness(bkRes.results || bkRes);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [activeBusiness, startDate, endDate]);

  const handleTabChange = (slug) => {
    setActiveBusiness(slug);
    setSearchParams({ business: slug });
  };

  const handleExport = async () => {
    const blob = await paymentService.exportPaymentsCsv({
      business_category__slug: activeBusiness,
      ...(startDate ? { start_date: startDate } : {}),
      ...(endDate ? { end_date: endDate } : {}),
    });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payments-${activeBusiness}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await paymentService.createPayment({
        ...form,
        booking: Number(form.booking),
      });
      setModalOpen(false);
      setForm({
        booking: "",
        amount: "",
        payment_date: new Date().toISOString().slice(0, 10),
        payment_method: "UPI",
        transaction_reference: "",
        status: "SUCCESSFUL",
        notes: "",
      });
      loadData();
    } catch (err) {
      setError(extractApiError(err, "Could not record payment."));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-navy-900">
            Business-Separated Payments
          </h1>
          <p className="text-sm text-slate-500">
            Each business maintains its own independent payment ledger and financial totals.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-navy-900 text-sm font-semibold hover:bg-slate-50"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            onClick={() => {
              setError("");
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 text-gold-300 text-sm font-semibold hover:bg-navy-800"
          >
            <Plus className="w-4 h-4" /> Record Payment
          </button>
        </div>
      </div>

      {/* Business Tabs */}
      <div className="flex flex-wrap gap-2">
        {BUSINESS_TABS.map((t) => (
          <button
            key={t.slug}
            onClick={() => handleTabChange(t.slug)}
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold border transition ${
              activeBusiness === t.slug
                ? "bg-navy-900 text-gold-300 border-navy-900 shadow"
                : "bg-white text-navy-800 border-slate-200 hover:border-gold-400"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Date Filters */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-wrap items-center gap-3">
        <span className="text-xs font-semibold uppercase text-slate-500">
          Filter Payment Dates:
        </span>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
        <span className="text-xs text-slate-400">to</span>
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
        {(startDate || endDate) && (
          <button
            onClick={() => {
              setStartDate("");
              setEndDate("");
            }}
            className="text-xs text-rose-600 font-semibold"
          >
            Clear
          </button>
        )}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading business payment ledger..." />
      ) : (
        <>
          {summary && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200">
                <p className="text-xs text-slate-500 uppercase font-semibold">
                  {summary.business_name} Total Revenue Booked
                </p>
                <p className="font-serif text-2xl font-bold text-navy-900 mt-2">
                  {formatMoney(summary.total_revenue_booked)}
                </p>
              </div>
              <div className="bg-emerald-50 rounded-2xl p-5 shadow-sm border border-emerald-200">
                <p className="text-xs text-emerald-700 uppercase font-semibold">
                  Payments Received
                </p>
                <p className="font-serif text-2xl font-bold text-emerald-900 mt-2">
                  {formatMoney(summary.payments_received)}
                </p>
              </div>
              <div className="bg-amber-50 rounded-2xl p-5 shadow-sm border border-amber-200">
                <p className="text-xs text-amber-700 uppercase font-semibold">
                  Outstanding Balances
                </p>
                <p className="font-serif text-2xl font-bold text-amber-900 mt-2">
                  {formatMoney(summary.outstanding_balance)}
                </p>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Payment ID</th>
                    <th className="px-5 py-3">Booking / Customer</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Method &amp; Ref</th>
                    <th className="px-5 py-3">Amount</th>
                    <th className="px-5 py-3">Booking Balance</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Recorded By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="px-5 py-8 text-center text-slate-500">
                        No payment records found for this business.
                      </td>
                    </tr>
                  ) : (
                    payments.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3.5 font-mono text-xs font-semibold">
                          {p.payment_code}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-navy-900">{p.customer_name}</p>
                          <p className="font-mono text-xs text-slate-500">
                            {p.booking_code} • {p.property_name}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-xs">{p.payment_date}</td>
                        <td className="px-5 py-3.5 text-xs">
                          <p className="font-medium">{p.payment_method}</p>
                          <p className="text-slate-500">{p.transaction_reference || "—"}</p>
                        </td>
                        <td className="px-5 py-3.5 font-bold text-navy-900">
                          {formatMoney(p.amount)}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-amber-700 font-semibold">
                          {formatMoney(p.booking_remaining_balance)}
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge status={p.status} />
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-500">
                          {p.recorded_by_name || "Staff"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Record Payment Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`Record ${BUSINESS_TABS.find((t) => t.slug === activeBusiness)?.label || "Payment"}`}
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-sm">{error}</div>
          )}
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Select Booking *
            </label>
            <select
              required
              value={form.booking}
              onChange={(e) => setForm({ ...form, booking: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">Choose Booking...</option>
              {bookingsForBusiness
                .filter((b) => b.status !== "CANCELLED")
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.booking_code} — {b.customer_name} (Bal: {formatMoney(b.remaining_balance)})
                  </option>
                ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Amount *
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Payment Date *
              </label>
              <input
                type="date"
                required
                value={form.payment_date}
                onChange={(e) => setForm({ ...form, payment_date: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Method
              </label>
              <select
                value={form.payment_method}
                onChange={(e) =>
                  setForm({ ...form, payment_method: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="UPI">UPI</option>
                <option value="CASH">Cash</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="CARD">Debit/Credit Card</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              placeholder="Transaction / Reference ID"
              value={form.transaction_reference}
              onChange={(e) =>
                setForm({ ...form, transaction_reference: e.target.value })
              }
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="SUCCESSFUL">Successful</option>
              <option value="PENDING">Pending</option>
              <option value="FAILED">Failed</option>
              <option value="REFUNDED">Refunded</option>
            </select>
          </div>

          <textarea
            rows="2"
            placeholder="Payment notes..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />

          <button
            type="submit"
            className="w-full py-2.5 rounded-full bg-navy-900 text-gold-300 font-semibold text-sm"
          >
            Save Payment Record
          </button>
        </form>
      </Modal>
    </div>
  );
}
