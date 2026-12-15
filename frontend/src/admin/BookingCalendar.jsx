import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Lock, Search } from "lucide-react";
import BusinessSelector from "../components/admin/BusinessSelector";
import LoadingSpinner from "../components/common/LoadingSpinner";
import Modal from "../components/common/Modal";
import StatusBadge from "../components/common/StatusBadge";
import BookingDetails from "./BookingDetails";
import { useSiteConfig } from "../context/SiteConfigContext";
import { extractApiError } from "../services/api";
import { bookingService } from "../services/bookingService";

const COLOR_STYLES = {
  GREEN: "bg-emerald-50 border-emerald-200 text-emerald-900",
  RED: "bg-rose-50 border-rose-300 text-rose-900",
  YELLOW: "bg-amber-50 border-amber-300 text-amber-900",
  GREY: "bg-slate-200 border-slate-300 text-slate-800",
  BLUE: "bg-sky-50 border-sky-300 text-sky-900",
};

const DOT_STYLES = {
  GREEN: "bg-emerald-500",
  RED: "bg-rose-500",
  YELLOW: "bg-amber-500",
  GREY: "bg-slate-500",
  BLUE: "bg-blue-500",
};

function fmtDate(d) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function BookingCalendar() {
  const { businesses, properties, formatMoney } = useSiteConfig();

  const [viewMode, setViewMode] = useState("month"); // month | week | day
  const [anchorDate, setAnchorDate] = useState(() => new Date());
  const [businessFilter, setBusinessFilter] = useState("");
  const [propertyFilter, setPropertyFilter] = useState("");
  const [search, setSearch] = useState("");

  const [calendarDays, setCalendarDays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [calendarError, setCalendarError] = useState("");
  const [selectedDay, setSelectedDay] = useState(null);
  const [activeBookingId, setActiveBookingId] = useState(null);

  // Block date modal state
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [blockError, setBlockError] = useState("");
  const [blockForm, setBlockForm] = useState({
    business_category: "",
    property: "",
    block_type: "BLOCKED",
    start_date: fmtDate(new Date()),
    end_date: fmtDate(new Date()),
    start_time: "",
    end_time: "",
    reason: "",
  });

  const dateRange = useMemo(() => {
    const d = new Date(anchorDate);
    if (viewMode === "month") {
      const start = new Date(d.getFullYear(), d.getMonth(), 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      return { start_date: fmtDate(start), end_date: fmtDate(end) };
    }
    if (viewMode === "week") {
      const day = d.getDay();
      const start = new Date(d);
      start.setDate(d.getDate() - day);
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      return { start_date: fmtDate(start), end_date: fmtDate(end) };
    }
    const iso = fmtDate(d);
    return { start_date: iso, end_date: iso };
  }, [anchorDate, viewMode]);

  const loadCalendar = () => {
    setLoading(true);
    setCalendarError("");
    const params = {
      start_date: dateRange.start_date,
      end_date: dateRange.end_date,
    };
    if (businessFilter) params.business = businessFilter;
    if (propertyFilter) params.property = propertyFilter;
    if (search.trim()) params.search = search.trim();

    bookingService
      .getCalendar(params)
      .then((res) => {
        setCalendarDays(res.days || []);
        if (selectedDay) {
          const updated = (res.days || []).find((x) => x.date === selectedDay.date);
          if (updated) setSelectedDay(updated);
        } else if (res.days?.length) {
          const todayIso = fmtDate(new Date());
          setSelectedDay(res.days.find((x) => x.date === todayIso) || res.days[0]);
        }
      })
      .catch((err) => setCalendarError(extractApiError(err, "Failed to load calendar.")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCalendar();
  }, [dateRange, businessFilter, propertyFilter]);

  const navigatePeriod = (dir) => {
    const d = new Date(anchorDate);
    if (viewMode === "month") d.setMonth(d.getMonth() + dir);
    else if (viewMode === "week") d.setDate(d.getDate() + dir * 7);
    else d.setDate(d.getDate() + dir);
    setAnchorDate(d);
  };

  const handleCreateBlock = async (e) => {
    e.preventDefault();
    setBlockError("");
    try {
      const payload = {
        ...blockForm,
        business_category: Number(blockForm.business_category || businesses[0]?.id),
        property: Number(blockForm.property || properties[0]?.id),
      };
      if (!payload.start_time) delete payload.start_time;
      if (!payload.end_time) delete payload.end_time;
      await bookingService.createAvailabilityBlock(payload);
      setBlockModalOpen(false);
      loadCalendar();
    } catch (err) {
      setBlockError(extractApiError(err, "Failed to block dates."));
    }
  };

  const leadingEmptyDays = useMemo(() => {
    if (viewMode !== "month" || !calendarDays.length) return [];
    const firstDayOfWeek = new Date(calendarDays[0].date + "T00:00:00").getDay();
    return Array.from({ length: firstDayOfWeek });
  }, [calendarDays, viewMode]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-navy-900">
            Interactive Booking Calendar
          </h1>
          <p className="text-sm text-slate-500">
            Click any date to inspect bookings, availability, and payment details.
          </p>
        </div>

        <button
          onClick={() => {
            setBlockError("");
            setBlockForm((p) => ({
              ...p,
              business_category: businesses[0]?.id || "",
              property: properties[0]?.id || "",
            }));
            setBlockModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 text-gold-300 text-sm font-semibold hover:bg-navy-800 transition"
        >
          <Lock className="w-4 h-4" /> Block Dates / Maintenance
        </button>
      </div>

      {/* Controls & Filters */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <BusinessSelector value={businessFilter} onChange={setBusinessFilter} />

          <div className="flex items-center gap-2">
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

            <div className="flex items-center gap-1">
              <input
                type="text"
                placeholder="Search customer..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && loadCalendar()}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm w-44"
              />
              <button
                onClick={loadCalendar}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-navy-900"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            {["month", "week", "day"].map((m) => (
              <button
                key={m}
                onClick={() => setViewMode(m)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                  viewMode === m ? "bg-navy-900 text-gold-300" : "text-slate-600"
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigatePeriod(-1)}
              className="p-2 rounded-lg border border-slate-300 hover:bg-slate-50"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-serif font-semibold text-navy-900 min-w-[160px] text-center">
              {anchorDate.toLocaleDateString("en-US", {
                month: "long",
                year: "numeric",
                ...(viewMode === "day" ? { day: "numeric" } : {}),
              })}
            </span>
            <button
              onClick={() => navigatePeriod(1)}
              className="p-2 rounded-lg border border-slate-300 hover:bg-slate-50"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Legend */}
      {calendarError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {calendarError}
        </div>
      )}
      <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-600">
        {[
          { color: "GREEN", label: "Available" },
          { color: "RED", label: "Confirmed Booking" },
          { color: "YELLOW", label: "Pending / Hold" },
          { color: "GREY", label: "Blocked / Maintenance" },
          { color: "BLUE", label: "Completed Booking" },
        ].map((item) => (
          <span key={item.color} className="inline-flex items-center gap-1.5">
            <span className={`w-3 h-3 rounded-full ${DOT_STYLES[item.color]}`} />
            {item.label}
          </span>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading real-time calendar..." />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Calendar Grid */}
          <div className="xl:col-span-8 bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
            {viewMode !== "day" && (
              <div className="grid grid-cols-7 gap-2 mb-2 text-center text-xs font-semibold text-slate-500">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                  <div key={d} className="py-1">
                    {d}
                  </div>
                ))}
              </div>
            )}

            <div
              className={`grid gap-2 ${
                viewMode === "day" ? "grid-cols-1" : "grid-cols-7"
              }`}
            >
              {leadingEmptyDays.map((_, idx) => (
                <div key={`empty-${idx}`} className="h-24 rounded-xl bg-slate-50/50" />
              ))}

              {calendarDays.map((day) => {
                const isSelected = selectedDay?.date === day.date;
                const dayNum = day.date.slice(8, 10);
                return (
                  <button
                    key={day.date}
                    onClick={() => setSelectedDay(day)}
                    className={`min-h-[96px] p-2 rounded-xl border text-left flex flex-col justify-between transition ${
                      COLOR_STYLES[day.color]
                    } ${isSelected ? "ring-2 ring-navy-900 shadow-md" : "hover:shadow"}`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xs font-bold">{dayNum}</span>
                      <span className={`w-2.5 h-2.5 rounded-full ${DOT_STYLES[day.color]}`} />
                    </div>
                    <div className="space-y-0.5 w-full overflow-hidden">
                      {day.bookings.slice(0, 2).map((b) => (
                        <div
                          key={b.id}
                          className="text-[10px] truncate bg-white/80 px-1.5 py-0.5 rounded font-medium"
                        >
                          {b.customer_name}
                        </div>
                      ))}
                      {day.bookings.length > 2 && (
                        <p className="text-[10px] font-semibold">
                          +{day.bookings.length - 2} more
                        </p>
                      )}
                      {day.bookings.length === 0 && day.blocks.length > 0 && (
                        <p className="text-[10px] font-medium truncate">
                          {day.blocks[0].block_type}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Date Agenda Panel */}
          <div className="xl:col-span-4 bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-4">
            <div className="border-b border-slate-100 pb-3">
              <p className="text-xs uppercase tracking-widest text-gold-600 font-semibold">
                Selected Date Details
              </p>
              <h3 className="font-serif text-xl font-bold text-navy-900 mt-0.5">
                {selectedDay?.date || "Select a date"}
              </h3>
              {selectedDay && (
                <p className="text-xs text-slate-500 mt-0.5">
                  Status: <strong>{selectedDay.status_label}</strong> •{" "}
                  {selectedDay.bookings_count} Booking(s)
                </p>
              )}
            </div>

            {selectedDay?.blocks?.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Blocked / Maintenance Slots
                </p>
                {selectedDay.blocks.map((blk) => (
                  <div
                    key={blk.id}
                    className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-xs flex items-start justify-between gap-2"
                  >
                    <div>
                      <p className="font-semibold text-navy-900">
                        {blk.business_name} • {blk.property_name}
                      </p>
                      <p className="text-slate-600">
                        {blk.block_type}: {blk.reason || "Blocked"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await bookingService.deleteAvailabilityBlock(blk.id);
                        loadCalendar();
                      }}
                      className="text-rose-600 hover:underline font-semibold shrink-0"
                    >
                      Unblock
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Bookings on This Date
              </p>
              {!selectedDay || selectedDay.bookings.length === 0 ? (
                <p className="text-sm text-slate-500 italic">
                  No bookings on this date for the active filters.
                </p>
              ) : (
                selectedDay.bookings.map((bk) => (
                  <button
                    key={bk.id}
                    onClick={() => setActiveBookingId(bk.id)}
                    className="w-full text-left p-4 rounded-xl bg-ivory-100 hover:bg-ivory-200/80 border border-slate-200 transition space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-navy-900">
                        {bk.booking_code}
                      </span>
                      <StatusBadge status={bk.status} />
                    </div>
                    <p className="font-semibold text-sm text-navy-900">
                      {bk.customer_name} ({bk.customer_phone})
                    </p>
                    <p className="text-xs text-slate-600">
                      {bk.business_name} • {bk.property_name}
                    </p>
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200">
                      <span>Total: {formatMoney(bk.total_amount)}</span>
                      <span className="font-semibold text-amber-700">
                        Bal: {formatMoney(bk.remaining_balance)}
                      </span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Booking Detail Slide-over */}
      {activeBookingId && (
        <BookingDetails
          bookingId={activeBookingId}
          onClose={() => setActiveBookingId(null)}
          onUpdated={loadCalendar}
        />
      )}

      {/* Block Date Modal */}
      <Modal
        isOpen={blockModalOpen}
        onClose={() => setBlockModalOpen(false)}
        title="Block Dates or Maintenance"
      >
        <form onSubmit={handleCreateBlock} className="space-y-4">
          {blockError && (
            <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-sm">
              {blockError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Business
              </label>
              <select
                value={blockForm.business_category}
                onChange={(e) =>
                  setBlockForm({ ...blockForm, business_category: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Property
              </label>
              <select
                value={blockForm.property}
                onChange={(e) =>
                  setBlockForm({ ...blockForm, property: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Block Type
              </label>
              <select
                value={blockForm.block_type}
                onChange={(e) =>
                  setBlockForm({ ...blockForm, block_type: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="BLOCKED">Blocked</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="TEMPORARY_HOLD">Temporary Hold</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Start Date
              </label>
              <input
                type="date"
                required
                value={blockForm.start_date}
                onChange={(e) =>
                  setBlockForm({ ...blockForm, start_date: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                End Date
              </label>
              <input
                type="date"
                required
                value={blockForm.end_date}
                onChange={(e) =>
                  setBlockForm({ ...blockForm, end_date: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Reason
            </label>
            <input
              value={blockForm.reason}
              onChange={(e) => setBlockForm({ ...blockForm, reason: e.target.value })}
              placeholder="Annual maintenance, VIP hold, etc."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-full bg-navy-900 text-gold-300 text-sm font-semibold"
          >
            Save Availability Block
          </button>
        </form>
      </Modal>
    </div>
  );
}
