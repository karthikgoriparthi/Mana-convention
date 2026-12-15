import { useEffect, useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import BusinessSelector from "../components/admin/BusinessSelector";
import LoadingSpinner from "../components/common/LoadingSpinner";
import Modal from "../components/common/Modal";
import StatusBadge from "../components/common/StatusBadge";
import BookingDetails from "./BookingDetails";
import { useSiteConfig } from "../context/SiteConfigContext";
import { extractApiError } from "../services/api";
import { bookingService } from "../services/bookingService";
import { paymentService } from "../services/paymentService";

export default function BookingManagement({ fixedBusinessSlug = "" }) {
  const { businesses, properties, reloadConfig, formatMoney } = useSiteConfig();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [businessFilter, setBusinessFilter] = useState(fixedBusinessSlug);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [activeBookingId, setActiveBookingId] = useState(null);

  // Create Booking Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [checkingAvail, setCheckingAvail] = useState(false);
  const [availResult, setAvailResult] = useState(null);
  const [adminProperties, setAdminProperties] = useState([]);
  const [adminRooms, setAdminRooms] = useState([]);
  const [selectedRoomIds, setSelectedRoomIds] = useState([]);

  const [newBooking, setNewBooking] = useState({
    business_slug: fixedBusinessSlug || "convention-hall",
    property: "",
    customer_name: "",
    customer_phone: "",
    customer_email: "",
    event_type: "",
    event_date: "",
    event_start_time: "",
    event_end_time: "",
    check_in_date: "",
    check_out_date: "",
    expected_guests: 100,
    adults: 2,
    children: 0,
    rooms_count: 1,
    total_amount: "",
    special_instructions: "",
  });

  useEffect(() => {
    setBusinessFilter(fixedBusinessSlug);
    if (fixedBusinessSlug) {
      setNewBooking((p) => ({ ...p, business_slug: fixedBusinessSlug }));
    }
  }, [fixedBusinessSlug]);

  const loadBookings = () => {
    setLoading(true);
    setLoadError("");
    const params = {};
    if (businessFilter) params.business_category__slug = businessFilter;
    if (statusFilter) params.status = statusFilter;
    if (search.trim()) params.search = search.trim();
    bookingService
      .getBookings(params)
      .then((res) => setBookings(res.results || res))
      .catch((err) => setLoadError(extractApiError(err, "Failed to load bookings.")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBookings();
  }, [businessFilter, statusFilter]);

  // Load admin properties when modal opens (includes all properties even if newly created)
  useEffect(() => {
    if (!createOpen) return;
    if (!businesses.length) {
      reloadConfig();
    }
    paymentService
      .getAdminProperties()
      .then((res) => {
        const list = res.results || res;
        setAdminProperties(list);
        if (list.length && !newBooking.property) {
          setNewBooking((p) => ({ ...p, property: String(list[0].id) }));
        }
      })
      .catch(() => {
        setAdminProperties(properties);
      });
  }, [createOpen]);

  const availableProperties = adminProperties.length ? adminProperties : properties;

  const eligibleProperties = useMemo(() => {
    if (!availableProperties.length) return [];
    const matched = availableProperties.filter((p) =>
      p.property_businesses?.some((pb) => pb.business_slug === newBooking.business_slug)
    );
    return matched.length ? matched : availableProperties;
  }, [availableProperties, newBooking.business_slug]);

  useEffect(() => {
    if (!createOpen || !eligibleProperties.length) return;
    if (!eligibleProperties.some((p) => String(p.id) === String(newBooking.property))) {
      setNewBooking((p) => ({
        ...p,
        property: String(eligibleProperties[0].id),
      }));
    }
  }, [createOpen, eligibleProperties, newBooking.property]);

  useEffect(() => {
    const propId = newBooking.property || eligibleProperties[0]?.id;
    if (!createOpen || newBooking.business_slug !== "rooms" || !propId) {
      setAdminRooms([]);
      setSelectedRoomIds([]);
      return;
    }
    paymentService
      .getAdminRooms({ property: propId, room_category__business_category__slug: "rooms" })
      .then((r) => {
        const list = r.results || r;
        setAdminRooms(list);
        setSelectedRoomIds((prev) => prev.filter((id) => list.some((rm) => rm.id === id)));
      })
      .catch(() => setAdminRooms([]));
  }, [createOpen, newBooking.business_slug, newBooking.property, eligibleProperties]);

  const toggleAdminRoom = (rm) => {
    setAvailResult(null);
    setSelectedRoomIds((prev) => {
      const next = prev.includes(rm.id)
        ? prev.filter((id) => id !== rm.id)
        : [...prev, rm.id];
      let nextTotal = "";
      if (newBooking.check_in_date && newBooking.check_out_date) {
        const nights = Math.round(
          (new Date(newBooking.check_out_date) - new Date(newBooking.check_in_date)) /
            (1000 * 60 * 60 * 24)
        );
        if (nights > 0 && next.length > 0) {
          const sumRate = adminRooms
            .filter((x) => next.includes(x.id))
            .reduce((acc, x) => acc + Number(x.base_price_per_night || 0), 0);
          nextTotal = (sumRate * nights).toFixed(2);
        }
      }
      setNewBooking((p) => ({
        ...p,
        rooms_count: Math.max(1, next.length),
        ...(nextTotal ? { total_amount: nextTotal } : {}),
      }));
      return next;
    });
  };

  useEffect(() => {
    if (
      !createOpen ||
      newBooking.business_slug !== "rooms" ||
      !selectedRoomIds.length ||
      !newBooking.check_in_date ||
      !newBooking.check_out_date
    ) {
      return;
    }
    const nights = Math.round(
      (new Date(newBooking.check_out_date) - new Date(newBooking.check_in_date)) /
        (1000 * 60 * 60 * 24)
    );
    if (nights > 0 && !newBooking.total_amount) {
      const sumRate = adminRooms
        .filter((x) => selectedRoomIds.includes(x.id))
        .reduce((acc, x) => acc + Number(x.base_price_per_night || 0), 0);
      if (sumRate > 0) {
        setNewBooking((p) => ({ ...p, total_amount: (sumRate * nights).toFixed(2) }));
      }
    }
  }, [
    createOpen,
    newBooking.business_slug,
    newBooking.check_in_date,
    newBooking.check_out_date,
    selectedRoomIds,
    adminRooms,
  ]);

  const handleBusinessSwitch = (slug) => {
    setAvailResult(null);
    setCreateError("");
    setSelectedRoomIds([]);
    setNewBooking((p) => ({
      ...p,
      business_slug: slug,
      total_amount: "",
    }));
  };

  const handleCheckModalAvailability = async () => {
    setCreateError("");
    setAvailResult(null);
    const propId = newBooking.property || eligibleProperties[0]?.id;
    if (!propId) {
      setCreateError("Please select a Property first.");
      return;
    }
    const params = { business: newBooking.business_slug, property: propId };
    if (newBooking.business_slug === "convention-hall") {
      if (!newBooking.event_date) {
        setCreateError("Select an event date first to check availability.");
        return;
      }
      if (
        newBooking.event_start_time &&
        newBooking.event_end_time &&
        newBooking.event_end_time <= newBooking.event_start_time
      ) {
        setCreateError("Event end time must be after start time.");
        return;
      }
      params.event_date = newBooking.event_date;
      if (newBooking.event_start_time) params.start_time = newBooking.event_start_time;
      if (newBooking.event_end_time) params.end_time = newBooking.event_end_time;
    } else {
      if (!newBooking.check_in_date || !newBooking.check_out_date) {
        setCreateError("Select both check-in and check-out dates first.");
        return;
      }
      if (newBooking.check_out_date <= newBooking.check_in_date) {
        setCreateError("Check-out date must be after check-in date.");
        return;
      }
      params.check_in_date = newBooking.check_in_date;
      params.check_out_date = newBooking.check_out_date;
      params.rooms_required = selectedRoomIds.length || newBooking.rooms_count || 1;
      if (newBooking.business_slug === "rooms" && selectedRoomIds.length > 0) {
        params.rooms = selectedRoomIds.join(",");
      }
    }

    setCheckingAvail(true);
    try {
      const res = await bookingService.checkAvailability(params);
      setAvailResult(res);
    } catch (err) {
      setCreateError(extractApiError(err, "Unable to check availability."));
    } finally {
      setCheckingAvail(false);
    }
  };

  const handleCreateBooking = async (e) => {
    e.preventDefault();
    setCreateError("");

    if (newBooking.business_slug === "convention-hall") {
      if (
        newBooking.event_start_time &&
        newBooking.event_end_time &&
        newBooking.event_end_time <= newBooking.event_start_time
      ) {
        setCreateError("Event end time must be after start time.");
        return;
      }
    } else if (
      newBooking.check_in_date &&
      newBooking.check_out_date &&
      newBooking.check_out_date <= newBooking.check_in_date
    ) {
      setCreateError("Check-out date must be after check-in date.");
      return;
    }

    let biz = businesses.find((b) => b.slug === newBooking.business_slug);
    if (!biz) {
      try {
        const freshBiz = await paymentService.getAdminBusinesses();
        const list = freshBiz.results || freshBiz;
        biz = list.find((b) => b.slug === newBooking.business_slug);
      } catch {
        // handled below
      }
    }
    if (!biz) {
      setCreateError(
        "Could not resolve selected business category. Please refresh the page."
      );
      return;
    }

    const propId = newBooking.property || eligibleProperties[0]?.id;
    if (!propId) {
      setCreateError("Please add a Property first under Properties before creating a booking.");
      return;
    }

    const payload = {
      business_category: biz.id,
      property: Number(propId),
      customer_name: newBooking.customer_name,
      customer_phone: newBooking.customer_phone,
      customer_email: newBooking.customer_email,
      total_amount: newBooking.total_amount || "0.00",
      special_instructions: newBooking.special_instructions,
      resources: [],
    };

    if (newBooking.business_slug === "convention-hall") {
      payload.event_type = newBooking.event_type;
      payload.event_date = newBooking.event_date;
      if (newBooking.event_start_time)
        payload.event_start_time = newBooking.event_start_time;
      if (newBooking.event_end_time)
        payload.event_end_time = newBooking.event_end_time;
      payload.expected_guests = Number(newBooking.expected_guests || 1);
    } else {
      if (
        newBooking.business_slug === "rooms" &&
        adminRooms.length > 0 &&
        selectedRoomIds.length === 0
      ) {
        setCreateError("Please select at least one room (101–108).");
        return;
      }
      payload.check_in_date = newBooking.check_in_date;
      payload.check_out_date = newBooking.check_out_date;
      payload.adults = Number(newBooking.adults || 1);
      payload.children = Number(newBooking.children || 0);
      payload.rooms_count = selectedRoomIds.length || Number(newBooking.rooms_count || 1);
      if (newBooking.business_slug === "rooms" && selectedRoomIds.length > 0) {
        payload.resources = adminRooms
          .filter((rm) => selectedRoomIds.includes(rm.id))
          .map((rm) => ({
            room: rm.id,
            room_category: rm.room_category,
            quantity: 1,
            unit_price: rm.base_price_per_night || "0.00",
          }));
      }
    }

    setSubmitting(true);
    try {
      await bookingService.createBooking(payload);
      setCreateOpen(false);
      setAvailResult(null);
      setSelectedRoomIds([]);
      setNewBooking((p) => ({
        ...p,
        customer_name: "",
        customer_phone: "",
        customer_email: "",
        event_type: "",
        event_date: "",
        event_start_time: "",
        event_end_time: "",
        check_in_date: "",
        check_out_date: "",
        total_amount: "",
        special_instructions: "",
      }));
      loadBookings();
    } catch (err) {
      setCreateError(extractApiError(err, "Failed to create booking."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-navy-900">
            {fixedBusinessSlug
              ? `${businesses.find((b) => b.slug === fixedBusinessSlug)?.name || ""} Bookings`
              : "Bookings"}
          </h1>
          <p className="text-sm text-slate-500">
            Click any booking row to inspect details, record payments, or print.
          </p>
        </div>

        <button
          onClick={() => {
            setCreateError("");
            setAvailResult(null);
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 text-gold-300 text-sm font-semibold hover:bg-navy-800 transition"
        >
          <Plus className="w-4 h-4" /> New Booking
        </button>
      </div>

      {loadError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {loadError}
        </div>
      )}

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
        {!fixedBusinessSlug && (
          <BusinessSelector value={businessFilter} onChange={setBusinessFilter} />
        )}

        <div className="flex flex-wrap gap-3 pt-1">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">All Statuses</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="PARTIALLY_PAID">Partially Paid</option>
            <option value="FULLY_PAID">Fully Paid</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <div className="flex items-center gap-2 ml-auto">
            <input
              placeholder="Search booking code, customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && loadBookings()}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm w-60"
            />
            <button
              onClick={loadBookings}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading bookings..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Booking Code</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Business &amp; Property</th>
                  <th className="px-5 py-3">Dates</th>
                  <th className="px-5 py-3">Total / Paid / Bal</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="px-5 py-8 text-center text-slate-500">
                      No bookings found. Click &ldquo;New Booking&rdquo; to create one.
                    </td>
                  </tr>
                ) : (
                  bookings.map((bk) => (
                    <tr
                      key={bk.id}
                      onClick={() => setActiveBookingId(bk.id)}
                      className="hover:bg-ivory-100 cursor-pointer transition"
                    >
                      <td className="px-5 py-4 font-mono text-xs font-bold text-navy-900">
                        {bk.booking_code}
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-semibold text-navy-900">{bk.customer_name}</p>
                        <p className="text-xs text-slate-500">{bk.customer_phone}</p>
                      </td>
                      <td className="px-5 py-4">
                        <p className="font-medium">{bk.business_name}</p>
                        <p className="text-xs text-slate-500">{bk.property_name}</p>
                      </td>
                      <td className="px-5 py-4 text-xs">
                        {bk.event_date ? (
                          <span>
                            {bk.event_date} ({bk.event_start_time || "Full"}-
                            {bk.event_end_time || "Day"})
                          </span>
                        ) : (
                          <span>
                            {bk.check_in_date} &rarr; {bk.check_out_date}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-xs">
                        <p className="font-semibold">{formatMoney(bk.total_amount)}</p>
                        <p className="text-emerald-700">Paid: {formatMoney(bk.total_paid)}</p>
                        <p className="text-amber-700">
                          Bal: {formatMoney(bk.remaining_balance)}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={bk.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {activeBookingId && (
        <BookingDetails
          bookingId={activeBookingId}
          onClose={() => setActiveBookingId(null)}
          onUpdated={loadBookings}
        />
      )}

      {/* Create Direct Booking Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Direct Booking"
      >
        <form onSubmit={handleCreateBooking} className="space-y-4">
          {createError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {createError}
            </div>
          )}

          {!fixedBusinessSlug && (
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1.5">
                Select Business *
              </label>
              <BusinessSelector
                value={newBooking.business_slug}
                onChange={handleBusinessSwitch}
                includeAll={false}
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Property *
            </label>
            <select
              required
              value={newBooking.property}
              onChange={(e) => {
                setAvailResult(null);
                setNewBooking({
                  ...newBooking,
                  property: e.target.value,
                  total_amount: "",
                });
              }}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              {eligibleProperties.length === 0 && (
                <option value="">No properties created yet</option>
              )}
              {eligibleProperties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.city})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              placeholder="Customer Name *"
              value={newBooking.customer_name}
              onChange={(e) =>
                setNewBooking({ ...newBooking, customer_name: e.target.value })
              }
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Phone *"
              value={newBooking.customer_phone}
              onChange={(e) =>
                setNewBooking({ ...newBooking, customer_phone: e.target.value })
              }
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="email"
              placeholder="Email (optional)"
              value={newBooking.customer_email}
              onChange={(e) =>
                setNewBooking({ ...newBooking, customer_email: e.target.value })
              }
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {newBooking.business_slug === "convention-hall" ? (
            <>
              <div>
                <input
                  placeholder="Event Type (e.g., Wedding)"
                  value={newBooking.event_type}
                  onChange={(e) =>
                    setNewBooking({ ...newBooking, event_type: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">Event Date *</label>
                  <input
                    type="date"
                    required
                    value={newBooking.event_date}
                    onChange={(e) => {
                      setAvailResult(null);
                      setNewBooking({ ...newBooking, event_date: e.target.value });
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">Start Time</label>
                  <input
                    type="time"
                    value={newBooking.event_start_time}
                    onChange={(e) => {
                      setAvailResult(null);
                      setNewBooking({
                        ...newBooking,
                        event_start_time: e.target.value,
                      });
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">End Time</label>
                  <input
                    type="time"
                    value={newBooking.event_end_time}
                    onChange={(e) => {
                      setAvailResult(null);
                      setNewBooking({
                        ...newBooking,
                        event_end_time: e.target.value,
                      });
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">
                  Expected Guests
                </label>
                <input
                  type="number"
                  min="1"
                  value={newBooking.expected_guests}
                  onChange={(e) =>
                    setNewBooking({ ...newBooking, expected_guests: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </>
          ) : (
            <>
              {newBooking.business_slug === "rooms" && adminRooms.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-[11px] font-semibold uppercase text-slate-600">
                      Select Rooms ({adminRooms[0]?.room_number} –{" "}
                      {adminRooms[adminRooms.length - 1]?.room_number}) *
                    </label>
                    <span className="text-[11px] text-slate-500">
                      {selectedRoomIds.length} selected
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {adminRooms.map((rm) => {
                      const active = selectedRoomIds.includes(rm.id);
                      const disabled = rm.status !== "AVAILABLE";
                      const unitStatus =
                        availResult?.rooms?.find((x) => x.id === rm.id) ||
                        availResult?.room_units?.find((x) => x.id === rm.id);
                      return (
                        <button
                          type="button"
                          key={rm.id}
                          disabled={disabled}
                          onClick={() => toggleAdminRoom(rm)}
                          className={`p-2 rounded-xl border text-left text-xs transition ${
                            active
                              ? "bg-navy-900 text-gold-300 border-navy-900"
                              : disabled
                              ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
                              : unitStatus && !unitStatus.available
                              ? "bg-rose-50 text-rose-800 border-rose-200"
                              : "bg-ivory-100 text-navy-900 border-slate-200 hover:border-gold-400"
                          }`}
                        >
                          <div className="flex items-center justify-between font-mono font-bold">
                            <span>Room {rm.room_number}</span>
                            {unitStatus && (
                              <span className="text-[10px] font-sans">
                                {unitStatus.available ? "Free" : "Booked"}
                              </span>
                            )}
                          </div>
                          <p
                            className={`text-[10px] ${
                              active ? "text-ivory-200" : "text-slate-600"
                            }`}
                          >
                            {rm.category_name}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">
                  Number of Rooms
                </label>
                <input
                  type="number"
                  min="1"
                  placeholder="Number of Rooms"
                  value={selectedRoomIds.length || newBooking.rooms_count}
                  readOnly={newBooking.business_slug === "rooms" && adminRooms.length > 0}
                  onChange={(e) => {
                    setAvailResult(null);
                    setNewBooking({
                      ...newBooking,
                      rooms_count: e.target.value,
                    });
                  }}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm read-only:bg-slate-50"
                />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">Check-In *</label>
                  <input
                    type="date"
                    required
                    value={newBooking.check_in_date}
                    onChange={(e) => {
                      setAvailResult(null);
                      setNewBooking({
                        ...newBooking,
                        check_in_date: e.target.value,
                        total_amount: "",
                      });
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">Check-Out *</label>
                  <input
                    type="date"
                    required
                    value={newBooking.check_out_date}
                    onChange={(e) => {
                      setAvailResult(null);
                      setNewBooking({
                        ...newBooking,
                        check_out_date: e.target.value,
                        total_amount: "",
                      });
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">Adults</label>
                  <input
                    type="number"
                    min="1"
                    value={newBooking.adults}
                    onChange={(e) =>
                      setNewBooking({ ...newBooking, adults: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-0.5">Children</label>
                  <input
                    type="number"
                    min="0"
                    value={newBooking.children}
                    onChange={(e) =>
                      setNewBooking({ ...newBooking, children: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 bg-ivory-100 rounded-xl p-3 border border-ivory-200">
            <button
              type="button"
              onClick={handleCheckModalAvailability}
              disabled={checkingAvail}
              className="px-3 py-1.5 rounded-lg bg-navy-800 text-gold-300 text-xs font-semibold hover:bg-navy-900"
            >
              {checkingAvail ? "Checking..." : "Check Availability"}
            </button>
            {availResult && (
              <div className="text-xs font-medium">
                {"available" in availResult ? (
                  <span className={availResult.available ? "text-emerald-700" : "text-rose-700"}>
                    {availResult.reason}
                  </span>
                ) : availResult.results?.length ? (
                  <span className="text-navy-900">
                    {availResult.results.filter((r) => r.available).length} of{" "}
                    {availResult.results.length} option(s) available
                  </span>
                ) : null}
              </div>
            )}
          </div>

          <div>
            <label className="block text-[11px] text-slate-500 mb-0.5">
              Total Booking Amount *
            </label>
            <input
              type="number"
              step="0.01"
              required
              placeholder="e.g. 50000.00"
              value={newBooking.total_amount}
              onChange={(e) =>
                setNewBooking({ ...newBooking, total_amount: e.target.value })
              }
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-full bg-navy-900 text-gold-300 font-semibold text-sm disabled:opacity-60"
          >
            {submitting ? "Creating Booking..." : "Validate Availability & Create Booking"}
          </button>
        </form>
      </Modal>
    </div>
  );
}
