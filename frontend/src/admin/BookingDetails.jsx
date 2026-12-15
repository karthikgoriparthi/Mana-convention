import { useEffect, useState } from "react";
import { Plus, Printer, X, XCircle } from "lucide-react";
import LoadingSpinner from "../components/common/LoadingSpinner";
import StatusBadge from "../components/common/StatusBadge";
import { useSiteConfig } from "../context/SiteConfigContext";
import { extractApiError } from "../services/api";
import { bookingService } from "../services/bookingService";
import { paymentService } from "../services/paymentService";

function localTodayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function BookingDetails({ bookingId, onClose, onUpdated }) {
  const { formatMoney } = useSiteConfig();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Add payment inline state
  const [showPayForm, setShowPayForm] = useState(false);
  const [payForm, setPayForm] = useState({
    amount: "",
    payment_date: localTodayIso(),
    payment_method: "UPI",
    transaction_reference: "",
    status: "SUCCESSFUL",
    notes: "",
  });

  // Edit booking inline state
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({
    status: "",
    total_amount: "",
    special_instructions: "",
  });

  const fetchBooking = () => {
    setLoading(true);
    bookingService
      .getBooking(bookingId)
      .then((data) => {
        setBooking(data);
        setEditForm({
          status: data.status,
          total_amount: data.total_amount,
          special_instructions: data.special_instructions || "",
        });
      })
      .catch((err) => setError(extractApiError(err, "Failed to load booking details.")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (bookingId) fetchBooking();
  }, [bookingId]);

  const handleAddPayment = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await paymentService.createPayment({
        booking: booking.id,
        ...payForm,
      });
      setShowPayForm(false);
      setPayForm({
        amount: "",
        payment_date: localTodayIso(),
        payment_method: "UPI",
        transaction_reference: "",
        status: "SUCCESSFUL",
        notes: "",
      });
      fetchBooking();
      onUpdated?.();
    } catch (err) {
      setError(extractApiError(err, "Could not record payment."));
    }
  };

  const handleUpdateBooking = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await bookingService.updateBooking(booking.id, editForm);
      setEditMode(false);
      fetchBooking();
      onUpdated?.();
    } catch (err) {
      setError(extractApiError(err, "Could not update booking."));
    }
  };

  const handleCancelBooking = async () => {
    if (!window.confirm(`Cancel booking ${booking.booking_code}?`)) return;
    setError("");
    try {
      await bookingService.cancelBooking(booking.id);
      fetchBooking();
      onUpdated?.();
    } catch (err) {
      setError(extractApiError(err, "Unable to cancel booking."));
    }
  };

  if (!bookingId) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-navy-950/60 backdrop-blur-sm">
      <div className="w-full max-w-2xl bg-white h-full overflow-y-auto shadow-2xl flex flex-col">
        <div className="sticky top-0 z-10 bg-navy-900 text-white px-6 py-4 flex items-center justify-between no-print">
          <div>
            <p className="text-xs uppercase tracking-widest text-gold-300">
              Booking Inspection
            </p>
            <h3 className="font-serif text-xl font-bold">
              {booking?.booking_code || "Loading..."}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-300 hover:bg-navy-800 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 flex-1">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}

          {loading ? (
            <LoadingSpinner label="Loading booking record..." />
          ) : (
            booking && (
              <>
                {/* Action Buttons */}
                <div className="flex flex-wrap gap-2 no-print">
                  <button
                    onClick={() => setEditMode((p) => !p)}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-900 text-xs font-semibold"
                  >
                    {editMode ? "Close Edit" : "Edit / Update Status"}
                  </button>
                  <button
                    onClick={() => setShowPayForm((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Payment
                  </button>
                  {booking.status !== "CANCELLED" && (
                    <button
                      onClick={handleCancelBooking}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Cancel Booking
                    </button>
                  )}
                  <button
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold ml-auto"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print Booking Details
                  </button>
                </div>

                {/* Edit Form */}
                {editMode && (
                  <form
                    onSubmit={handleUpdateBooking}
                    className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3 no-print"
                  >
                    <h4 className="font-semibold text-sm text-navy-900">
                      Update Booking Status &amp; Amount
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Booking Status
                        </label>
                        <select
                          value={editForm.status}
                          onChange={(e) =>
                            setEditForm({ ...editForm, status: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                        >
                          <option value="CONFIRMED">Confirmed</option>
                          <option value="PARTIALLY_PAID">Partially Paid</option>
                          <option value="FULLY_PAID">Fully Paid</option>
                          <option value="COMPLETED">Completed</option>
                          <option value="CANCELLED">Cancelled</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          Total Booking Amount
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={editForm.total_amount}
                          onChange={(e) =>
                            setEditForm({ ...editForm, total_amount: e.target.value })
                          }
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Special Instructions
                      </label>
                      <textarea
                        rows="2"
                        value={editForm.special_instructions}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            special_instructions: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-navy-900 text-gold-300 text-xs font-semibold"
                    >
                      Save Changes
                    </button>
                  </form>
                )}

                {/* Add Payment Form */}
                {showPayForm && (
                  <form
                    onSubmit={handleAddPayment}
                    className="bg-emerald-50/70 rounded-2xl p-4 border border-emerald-200 space-y-3 no-print"
                  >
                    <h4 className="font-semibold text-sm text-emerald-950">
                      Record Payment for {booking.business_name}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="number"
                        step="0.01"
                        required
                        placeholder="Amount"
                        value={payForm.amount}
                        onChange={(e) =>
                          setPayForm({ ...payForm, amount: e.target.value })
                        }
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                      />
                      <input
                        type="date"
                        required
                        value={payForm.payment_date}
                        onChange={(e) =>
                          setPayForm({ ...payForm, payment_date: e.target.value })
                        }
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                      />
                      <select
                        value={payForm.payment_method}
                        onChange={(e) =>
                          setPayForm({ ...payForm, payment_method: e.target.value })
                        }
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        <option value="UPI">UPI</option>
                        <option value="CASH">Cash</option>
                        <option value="BANK_TRANSFER">Bank Transfer</option>
                        <option value="CARD">Debit/Credit Card</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        placeholder="Transaction / Reference ID"
                        value={payForm.transaction_reference}
                        onChange={(e) =>
                          setPayForm({
                            ...payForm,
                            transaction_reference: e.target.value,
                          })
                        }
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                      />
                      <input
                        placeholder="Notes"
                        value={payForm.notes}
                        onChange={(e) =>
                          setPayForm({ ...payForm, notes: e.target.value })
                        }
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold"
                    >
                      Save Payment Entry
                    </button>
                  </form>
                )}

                {/* CUSTOMER DETAILS */}
                <section className="bg-slate-50 rounded-2xl p-5 border border-slate-200">
                  <h4 className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-3">
                    Customer Details
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <DetailRow label="Customer Name" value={booking.customer_details?.full_name} />
                    <DetailRow label="Phone Number" value={booking.customer_details?.phone} />
                    <DetailRow label="Email" value={booking.customer_details?.email || "—"} />
                    <DetailRow label="Address" value={booking.customer_details?.address || "—"} />
                  </div>
                </section>

                {/* BOOKING DETAILS */}
                <section className="bg-slate-50 rounded-2xl p-5 border border-slate-200">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-bold uppercase tracking-widest text-slate-500">
                      Booking Details
                    </h4>
                    <StatusBadge status={booking.status} />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <DetailRow label="Booking ID" value={booking.booking_code} />
                    <DetailRow label="Business Category" value={booking.business_name} />
                    <DetailRow label="Property / Location" value={booking.property_name} />
                    <DetailRow
                      label="Facility / Hall / Room"
                      value={
                        booking.resources
                          ?.map(
                            (r) =>
                              `${r.hall_name || r.room_number || r.room_category_name || r.facility_name} (x${r.quantity})`
                          )
                          .join(", ") || "General"
                      }
                    />
                    <DetailRow label="Booking Date" value={booking.booking_date} />
                    {booking.event_date ? (
                      <DetailRow
                        label="Event Date & Time"
                        value={`${booking.event_date} (${booking.event_start_time || "Full"} - ${booking.event_end_time || "Day"})`}
                      />
                    ) : (
                      <>
                        <DetailRow label="Check-In Date" value={booking.check_in_date || "—"} />
                        <DetailRow label="Check-Out Date" value={booking.check_out_date || "—"} />
                      </>
                    )}
                    <DetailRow
                      label="Guests"
                      value={`${booking.expected_guests} Total (${booking.adults} Adults, ${booking.children} Children)`}
                    />
                    <DetailRow label="Rooms" value={booking.rooms_count} />
                  </div>
                  {(booking.additional_requirements || booking.special_instructions) && (
                    <div className="mt-3 pt-3 border-t border-slate-200 text-xs text-slate-600 space-y-1">
                      {booking.additional_requirements && (
                        <p>
                          <strong>Requirements:</strong> {booking.additional_requirements}
                        </p>
                      )}
                      {booking.special_instructions && (
                        <p>
                          <strong>Special Instructions:</strong> {booking.special_instructions}
                        </p>
                      )}
                    </div>
                  )}
                </section>

                {/* PAYMENT DETAILS */}
                <section className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-widest text-slate-500">
                      Payment Details ({booking.business_name})
                    </h4>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-navy-900 text-gold-300">
                      {booking.payment_status_label}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-white rounded-xl p-3 border border-slate-200">
                      <p className="text-[11px] text-slate-500">Total Amount</p>
                      <p className="font-bold text-navy-900">
                        {formatMoney(booking.total_amount)}
                      </p>
                    </div>
                    <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-200">
                      <p className="text-[11px] text-emerald-700">Total Received</p>
                      <p className="font-bold text-emerald-900">
                        {formatMoney(booking.total_paid)}
                      </p>
                    </div>
                    <div className="bg-amber-50 rounded-xl p-3 border border-amber-200">
                      <p className="text-[11px] text-amber-700">Remaining Balance</p>
                      <p className="font-bold text-amber-900">
                        {formatMoney(booking.remaining_balance)}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-slate-600 mb-2">
                      Complete Payment Transaction History
                    </p>
                    {booking.payments?.length === 0 ? (
                      <p className="text-xs text-slate-500 italic">
                        No payment transactions recorded yet.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {booking.payments.map((p) => (
                          <div
                            key={p.id}
                            className="bg-white rounded-xl p-3 border border-slate-200 flex items-center justify-between text-xs"
                          >
                            <div>
                              <p className="font-semibold text-navy-900">
                                {p.payment_date} • {p.payment_method} ({p.payment_code})
                              </p>
                              <p className="text-slate-500">
                                Ref: {p.transaction_reference || "N/A"} • By:{" "}
                                {p.recorded_by_name || "Staff"}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-navy-900">{formatMoney(p.amount)}</p>
                              <StatusBadge status={p.status} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              </>
            )
          )}
        </div>
      </div>
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <div>
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className="font-medium text-navy-900">{value}</p>
    </div>
  );
}
