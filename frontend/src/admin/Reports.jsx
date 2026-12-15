import { useEffect, useState } from "react";
import LoadingSpinner from "../components/common/LoadingSpinner";
import { useSiteConfig } from "../context/SiteConfigContext";
import { paymentService } from "../services/paymentService";

export default function Reports() {
  const { properties, formatMoney } = useSiteConfig();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [propertyId, setPropertyId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (propertyId) params.property = propertyId;
    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;
    paymentService
      .getReports(params)
      .then((r) => setReports(r.reports || []))
      .finally(() => setLoading(false));
  }, [propertyId, startDate, endDate]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-navy-900">
          Business-Wise Financial &amp; Booking Reports
        </h1>
        <p className="text-sm text-slate-500">
          Separate financial figures and payment method breakdowns for each business.
        </p>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-wrap gap-3">
        <select
          value={propertyId}
          onChange={(e) => setPropertyId(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Properties</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      {loading ? (
        <LoadingSpinner label="Generating reports..." />
      ) : (
        <div className="space-y-6">
          {reports.map((rep) => (
            <div
              key={rep.business_slug}
              className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-5"
            >
              <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                <h2 className="font-serif text-2xl font-bold text-navy-900">
                  {rep.business_name} Report
                </h2>
                <span className="text-xs text-slate-500">
                  {rep.total_inquiries} Inquiries • {rep.confirmed_bookings} Active Bookings
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-slate-50 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Total Booked Revenue</p>
                  <p className="font-serif text-xl font-bold text-navy-900 mt-1">
                    {formatMoney(rep.total_revenue_booked)}
                  </p>
                </div>
                <div className="bg-emerald-50 rounded-xl p-4">
                  <p className="text-xs text-emerald-700">Total Payments Received</p>
                  <p className="font-serif text-xl font-bold text-emerald-900 mt-1">
                    {formatMoney(rep.payments_received)}
                  </p>
                </div>
                <div className="bg-amber-50 rounded-xl p-4">
                  <p className="text-xs text-amber-700">Outstanding Balances</p>
                  <p className="font-serif text-xl font-bold text-amber-900 mt-1">
                    {formatMoney(rep.outstanding_balance)}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase text-slate-500 mb-2">
                  Payment Methods Breakdown
                </p>
                {rep.payment_methods?.length === 0 ? (
                  <p className="text-xs text-slate-400">No successful payments recorded yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-3">
                    {rep.payment_methods.map((pm) => (
                      <div
                        key={pm.method}
                        className="px-4 py-2 rounded-xl bg-ivory-100 border border-ivory-200 text-xs"
                      >
                        <span className="font-semibold text-navy-900">{pm.method}:</span>{" "}
                        {formatMoney(pm.total)}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
