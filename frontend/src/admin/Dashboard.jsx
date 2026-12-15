import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, CalendarDays, ClipboardList, CreditCard, TrendingUp } from "lucide-react";
import BusinessSelector from "../components/admin/BusinessSelector";
import LoadingSpinner from "../components/common/LoadingSpinner";
import StatusBadge from "../components/common/StatusBadge";
import { useSiteConfig } from "../context/SiteConfigContext";
import { bookingService } from "../services/bookingService";

export default function Dashboard() {
  const { properties, formatMoney } = useSiteConfig();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [businessFilter, setBusinessFilter] = useState("");
  const [propertyFilter, setPropertyFilter] = useState("");

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (businessFilter) params.business = businessFilter;
    if (propertyFilter) params.property = propertyFilter;
    bookingService
      .getDashboard(params)
      .then(setData)
      .finally(() => setLoading(false));
  }, [businessFilter, propertyFilter]);

  const overall = data?.overall || {};
  const byBiz = data?.by_business || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-navy-900">
            Dashboard
          </h1>
          <p className="text-sm text-slate-500">
            Quick overview of inquiries, bookings, and business-wise payments.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/admin/bookings"
            className="px-4 py-2 rounded-xl bg-navy-900 text-gold-300 text-sm font-semibold hover:bg-navy-800"
          >
            + Bookings
          </Link>
          <Link
            to="/admin/calendar"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white text-navy-900 text-sm font-semibold hover:bg-slate-50"
          >
            <CalendarDays className="w-4 h-4" /> Calendar
          </Link>
        </div>
      </div>

      {/* Simple Business & Property Selector */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <BusinessSelector value={businessFilter} onChange={setBusinessFilter} />

        <select
          value={propertyFilter}
          onChange={(e) => setPropertyFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          <option value="">All Properties</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading dashboard..." />
      ) : (
        <>
          {/* 4 Simple Key Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Inquiries"
              value={overall.total_inquiries ?? 0}
              icon={ClipboardList}
            />
            <StatCard
              label="Confirmed Bookings"
              value={overall.total_confirmed_bookings ?? 0}
              icon={CalendarCheck}
            />
            <StatCard
              label="Payments Received"
              value={formatMoney(overall.total_payments_received)}
              icon={CreditCard}
              highlight="emerald"
            />
            <StatCard
              label="Outstanding Balance"
              value={formatMoney(overall.outstanding_payments)}
              icon={TrendingUp}
              highlight="amber"
            />
          </div>

          {/* Separate Business Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {Object.values(byBiz).map((b) => (
              <div
                key={b.business_slug}
                className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="font-serif text-lg font-bold text-navy-900">
                    {b.business_name}
                  </h3>
                  <Link
                    to={`/admin/payments?business=${b.business_slug}`}
                    className="text-xs font-semibold text-gold-600 hover:underline"
                  >
                    Payments &rarr;
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="bg-slate-50 rounded-xl p-2.5">
                    <p className="text-slate-500">Inquiries / Bookings</p>
                    <p className="font-bold text-navy-900 text-sm mt-0.5">
                      {b.total_inquiries} / {b.confirmed_bookings}
                    </p>
                  </div>
                  <div className="bg-emerald-50 rounded-xl p-2.5">
                    <p className="text-emerald-700">Received</p>
                    <p className="font-bold text-emerald-900 text-sm mt-0.5">
                      {formatMoney(b.payments_received)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Recent Inquiries */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold text-navy-900">
                Recent Inquiries
              </h3>
              <Link
                to="/admin/inquiries"
                className="text-xs font-semibold text-gold-600 hover:underline"
              >
                View All &rarr;
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-2.5">Customer</th>
                    <th className="px-5 py-2.5">Business</th>
                    <th className="px-5 py-2.5">Property</th>
                    <th className="px-5 py-2.5">Date</th>
                    <th className="px-5 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data?.recent_inquiries?.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="px-5 py-6 text-center text-slate-500 text-sm">
                        No inquiries yet.
                      </td>
                    </tr>
                  ) : (
                    data?.recent_inquiries?.map((inq) => (
                      <tr key={inq.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3">
                          <p className="font-medium text-navy-900">{inq.customer_name}</p>
                          <p className="text-xs text-slate-500">{inq.phone}</p>
                        </td>
                        <td className="px-5 py-3 text-xs">{inq.business_name}</td>
                        <td className="px-5 py-3 text-xs">{inq.property_name}</td>
                        <td className="px-5 py-3 text-xs">
                          {inq.event_date || inq.check_in_date || "—"}
                        </td>
                        <td className="px-5 py-3">
                          <StatusBadge status={inq.status} />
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
    </div>
  );
}

function StatCard({ label, value, icon: Icon, highlight }) {
  const accent =
    highlight === "emerald"
      ? "text-emerald-700 bg-emerald-50"
      : highlight === "amber"
      ? "text-amber-700 bg-amber-50"
      : "text-navy-900 bg-slate-100";

  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        <span className={`p-2 rounded-lg ${accent}`}>
          <Icon className="w-4 h-4" />
        </span>
      </div>
      <p className="mt-2 font-serif text-xl font-bold text-navy-900">{value}</p>
    </div>
  );
}
