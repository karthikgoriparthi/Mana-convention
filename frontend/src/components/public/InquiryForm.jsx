import { useEffect, useMemo, useState } from "react";
import { CalendarCheck, CheckCircle2, Info, Search } from "lucide-react";
import { useSiteConfig } from "../../context/SiteConfigContext";
import { extractApiError } from "../../services/api";
import { publicService } from "../../services/publicService";

export default function InquiryForm({
  defaultBusinessSlug = "convention-hall",
  lockBusiness = false,
  allowedBusinessSlugs = null,
  preselectedPropertyId = "",
  lockProperty = false,
  preselectedHallId = "",
  preselectedRoomCategoryId = "",
}) {
  const { businesses, properties, formatMoney } = useSiteConfig();

  const [selectedSlug, setSelectedSlug] = useState(defaultBusinessSlug);
  const [propertyId, setPropertyId] = useState(preselectedPropertyId ? String(preselectedPropertyId) : "");
  const [roomUnits, setRoomUnits] = useState([]);
  const [selectedRoomIds, setSelectedRoomIds] = useState([]);

  const [form, setForm] = useState({
    customer_name: "",
    phone: "",
    email: "",
    event_type: "",
    event_date: "",
    event_start_time: "",
    event_end_time: "",
    expected_guests: 100,
    check_in_date: "",
    check_out_date: "",
    adults: 2,
    children: 0,
    rooms_required: 1,
    additional_requirements: "",
    special_instructions: "",
  });

  const [availabilityStatus, setAvailabilityStatus] = useState(null);
  const [checkingAvail, setCheckingAvail] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedInquiry, setSubmittedInquiry] = useState(null);

  useEffect(() => {
    setSelectedSlug(defaultBusinessSlug);
  }, [defaultBusinessSlug]);

  useEffect(() => {
    if (preselectedPropertyId) {
      setPropertyId(String(preselectedPropertyId));
    }
  }, [preselectedPropertyId]);

  const activeBusiness = useMemo(
    () => businesses.find((b) => b.slug === selectedSlug),
    [businesses, selectedSlug]
  );

  // Filter properties that operate the selected business
  const eligibleProperties = useMemo(() => {
    if (!properties.length) return [];
    const filtered = properties.filter((p) =>
      p.property_businesses?.some(
        (pb) => pb.business_slug === selectedSlug && pb.is_active
      )
    );
    if (selectedSlug === "rooms" || selectedSlug === "convention-hall") {
      return filtered;
    }
    return filtered.length ? filtered : properties;
  }, [properties, selectedSlug]);

  useEffect(() => {
    if (lockProperty && preselectedPropertyId) {
      setPropertyId(String(preselectedPropertyId));
      return;
    }
    if (eligibleProperties.length && !eligibleProperties.some((p) => String(p.id) === String(propertyId))) {
      setPropertyId(String(eligibleProperties[0].id));
    } else if (!eligibleProperties.length) {
      setPropertyId("");
    }
  }, [eligibleProperties, propertyId, lockProperty, preselectedPropertyId]);

  useEffect(() => {
    if (selectedSlug !== "rooms" || !propertyId) {
      setRoomUnits([]);
      setSelectedRoomIds([]);
      return;
    }
    publicService
      .getRooms({ property: propertyId, room_category__business_category__slug: "rooms" })
      .then((list) => {
        setRoomUnits(list);
        setSelectedRoomIds((prev) =>
          prev.filter((id) => list.some((rm) => rm.id === id))
        );
      })
      .catch(() => setRoomUnits([]));
  }, [selectedSlug, propertyId]);

  const toggleRoomSelection = (roomId) => {
    setAvailabilityStatus(null);
    setError("");
    setSelectedRoomIds((prev) => {
      const next = prev.includes(roomId)
        ? prev.filter((id) => id !== roomId)
        : [...prev, roomId];
      setForm((f) => ({ ...f, rooms_required: Math.max(1, next.length) }));
      return next;
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setAvailabilityStatus(null);
  };

  const validateSchedule = () => {
    if (selectedSlug === "convention-hall") {
      if (!form.event_date) {
        return "Select an event date first.";
      }
      if (
        form.event_start_time &&
        form.event_end_time &&
        form.event_end_time <= form.event_start_time
      ) {
        return "Event end time must be after start time.";
      }
    } else {
      if (!form.check_in_date || !form.check_out_date) {
        return "Select both check-in and check-out dates first.";
      }
      if (form.check_out_date <= form.check_in_date) {
        return "Check-out date must be after check-in date.";
      }
    }
    return "";
  };

  const handleCheckAvailability = async () => {
    setError("");
    if (!propertyId) {
      setError("Please select a property location first.");
      return;
    }
    const validationError = validateSchedule();
    if (validationError) {
      setError(validationError);
      return;
    }
    setCheckingAvail(true);
    try {
      let params = { business: selectedSlug, property: propertyId };
      if (selectedSlug === "convention-hall") {
        params.event_date = form.event_date;
        if (form.event_start_time) params.start_time = form.event_start_time;
        if (form.event_end_time) params.end_time = form.event_end_time;
      } else {
        params.check_in_date = form.check_in_date;
        params.check_out_date = form.check_out_date;
        params.rooms_required = selectedRoomIds.length || form.rooms_required;
        if (selectedSlug === "rooms" && selectedRoomIds.length > 0) {
          params.rooms = selectedRoomIds.join(",");
        }
      }
      const res = await publicService.checkAvailability(params);
      setAvailabilityStatus(res);
    } catch (err) {
      setError(extractApiError(err, "Unable to check availability right now."));
    } finally {
      setCheckingAvail(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!activeBusiness || !propertyId) {
      setError("Please select a business and property location.");
      return;
    }
    const validationError = validateSchedule();
    if (validationError) {
      setError(validationError);
      return;
    }
    if (selectedSlug === "rooms" && roomUnits.length > 0 && selectedRoomIds.length === 0) {
      setError("Please select at least one room (101–108).");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        business_category: activeBusiness.id,
        property: Number(propertyId),
        customer_name: form.customer_name,
        phone: form.phone,
        email: form.email,
        additional_requirements: form.additional_requirements,
        special_instructions: form.special_instructions,
      };
      if (selectedSlug === "convention-hall") {
        if (preselectedHallId) payload.hall = Number(preselectedHallId);
        payload.event_type = form.event_type;
        payload.event_date = form.event_date;
        if (form.event_start_time) payload.event_start_time = form.event_start_time;
        if (form.event_end_time) payload.event_end_time = form.event_end_time;
        payload.expected_guests = Number(form.expected_guests || 1);
      } else {
        if (preselectedRoomCategoryId) payload.room_category = Number(preselectedRoomCategoryId);
        if (selectedSlug === "rooms" && selectedRoomIds.length > 0) {
          payload.rooms = selectedRoomIds;
        }
        payload.check_in_date = form.check_in_date;
        payload.check_out_date = form.check_out_date;
        payload.adults = Number(form.adults || 1);
        payload.children = Number(form.children || 0);
        payload.rooms_required = selectedRoomIds.length || Number(form.rooms_required || 1);
      }

      const data = await publicService.submitInquiry(payload);
      setSubmittedInquiry(data);
    } catch (err) {
      setError(extractApiError(err, "Could not submit inquiry. Check your fields."));
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedInquiry) {
    return (
      <div className="bg-white rounded-2xl p-8 shadow-xl border border-gold-400/30 text-center">
        <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h3 className="font-serif text-2xl font-semibold text-navy-900">
          Inquiry Received
        </h3>
        <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
          Thank you, <strong>{submittedInquiry.customer_name}</strong>. Your inquiry reference is{" "}
          <span className="font-mono font-semibold text-navy-900 bg-ivory-200 px-2 py-0.5 rounded">
            {submittedInquiry.inquiry_code}
          </span>
          . Our concierge team will verify availability and contact you shortly to confirm your reservation.
        </p>
        <button
          onClick={() => {
            setSubmittedInquiry(null);
            setAvailabilityStatus(null);
            setSelectedRoomIds([]);
          }}
          className="mt-6 px-6 py-2.5 rounded-full bg-navy-900 text-white text-sm font-medium hover:bg-navy-800 transition"
        >
          Submit Another Inquiry
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl p-6 sm:p-8 shadow-xl border border-gold-400/20 space-y-6"
    >
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="font-serif text-2xl text-navy-900 font-semibold">
            Request Booking Inquiry
          </h3>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-gold-500" />
            Inquiries are verified by our team before final confirmation.
          </p>
        </div>
      </div>

      {!lockBusiness && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {[
            { slug: "convention-hall", label: "Convention Hall" },
            { slug: "resort", label: "Resort" },
            { slug: "rooms", label: "Rooms" },
          ]
            .filter(
              (tab) =>
                !allowedBusinessSlugs ||
                allowedBusinessSlugs.length === 0 ||
                allowedBusinessSlugs.includes(tab.slug)
            )
            .map((tab) => (
              <button
                type="button"
                key={tab.slug}
                onClick={() => {
                  setSelectedSlug(tab.slug);
                  setAvailabilityStatus(null);
                  setError("");
                }}
                className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold border transition ${
                  selectedSlug === tab.slug
                    ? "bg-navy-900 text-gold-300 border-navy-900 shadow"
                    : "bg-ivory-100 text-navy-800 border-slate-200 hover:border-gold-400"
                }`}
              >
                {tab.label}
              </button>
            ))}
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {error}
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
          Property / Location *
        </label>
        <select
          value={propertyId}
          disabled={lockProperty}
          onChange={(e) => {
            setPropertyId(e.target.value);
            setAvailabilityStatus(null);
            setError("");
          }}
          required
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-gold-400 focus:border-gold-400 outline-none disabled:bg-slate-100"
        >
          {eligibleProperties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.city})
            </option>
          ))}
        </select>
      </div>

      {selectedSlug === "convention-hall" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Event Type *
            </label>
            <input
              type="text"
              name="event_type"
              value={form.event_type}
              onChange={handleChange}
              required
              placeholder="Wedding, Gala, Seminar"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-gold-400 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Event Date *
            </label>
            <input
              type="date"
              name="event_date"
              value={form.event_date}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-gold-400 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Start Time
            </label>
            <input
              type="time"
              name="event_start_time"
              value={form.event_start_time}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-gold-400 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              End Time
            </label>
            <input
              type="time"
              name="event_end_time"
              value={form.event_end_time}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-gold-400 outline-none"
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Check-In Date *
            </label>
            <input
              type="date"
              name="check_in_date"
              value={form.check_in_date}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-gold-400 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Check-Out Date *
            </label>
            <input
              type="date"
              name="check_out_date"
              value={form.check_out_date}
              onChange={handleChange}
              required
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-gold-400 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Adults
            </label>
            <input
              type="number"
              min="1"
              name="adults"
              value={form.adults}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-gold-400 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Children
            </label>
            <input
              type="number"
              min="0"
              name="children"
              value={form.children}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-gold-400 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Rooms
            </label>
            <input
              type="number"
              min="1"
              name="rooms_required"
              value={selectedRoomIds.length || form.rooms_required}
              readOnly={selectedSlug === "rooms" && roomUnits.length > 0}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-gold-400 outline-none read-only:bg-slate-50"
            />
          </div>
        </div>
      )}

      {selectedSlug === "rooms" && roomUnits.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Select Rooms ({roomUnits[0]?.room_number} – {roomUnits[roomUnits.length - 1]?.room_number}) *
            </label>
            <span className="text-xs text-slate-500">
              {selectedRoomIds.length} room(s) selected
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {roomUnits.map((rm) => {
              const isSelected = selectedRoomIds.includes(rm.id);
              const unitStatus =
                availabilityStatus?.rooms?.find((x) => x.id === rm.id) ||
                availabilityStatus?.room_units?.find((x) => x.id === rm.id);
              const isBooked = unitStatus && !unitStatus.available;
              return (
                <button
                  type="button"
                  key={rm.id}
                  onClick={() => toggleRoomSelection(rm.id)}
                  className={`p-3 rounded-xl border text-left transition ${
                    isSelected
                      ? "bg-navy-900 text-gold-300 border-navy-900 shadow"
                      : isBooked
                      ? "bg-rose-50 border-rose-200 text-rose-800"
                      : "bg-ivory-100 border-slate-200 text-navy-900 hover:border-gold-400"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-sm">
                      Room {rm.room_number}
                    </span>
                    {unitStatus && (
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                          unitStatus.available
                            ? isSelected
                              ? "bg-emerald-500/20 text-emerald-200"
                              : "bg-emerald-100 text-emerald-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {unitStatus.available ? "Free" : "Booked"}
                      </span>
                    )}
                  </div>
                  <p
                    className={`text-[11px] mt-0.5 ${
                      isSelected ? "text-ivory-200" : "text-slate-600"
                    }`}
                  >
                    {rm.category_name}
                  </p>
                  {rm.base_price_per_night && (
                    <p
                      className={`text-[11px] font-semibold mt-0.5 ${
                        isSelected ? "text-gold-300" : "text-navy-800"
                      }`}
                    >
                      {formatMoney(rm.base_price_per_night)}/night
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Live Availability Verification */}
      <div className="bg-ivory-100 rounded-xl p-3.5 border border-ivory-200 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCheckAvailability}
            disabled={checkingAvail}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-navy-800 text-gold-300 text-xs font-semibold hover:bg-navy-900 transition"
          >
            <Search className="w-3.5 h-3.5" />
            {checkingAvail ? "Checking..." : "Check Live Availability"}
          </button>

          {availabilityStatus && (
            <div className="text-xs font-medium">
              {"available" in availabilityStatus ? (
                <span
                  className={
                    availabilityStatus.available ? "text-emerald-700" : "text-rose-700"
                  }
                >
                  {availabilityStatus.reason}
                </span>
              ) : availabilityStatus.results?.length ? (
                <span className="text-navy-900">
                  {availabilityStatus.results.filter((r) => r.available).length} of{" "}
                  {availabilityStatus.results.length} option(s) available
                </span>
              ) : (
                <span className="text-slate-600">No active inventory found for selection.</span>
              )}
            </div>
          )}
        </div>

        {availabilityStatus?.results?.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            {availabilityStatus.results.map((item) => (
              <div
                key={item.id}
                className={`px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                  item.available
                    ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                    : "bg-rose-50 border-rose-200 text-rose-900"
                }`}
              >
                <span className="font-semibold truncate">{item.name}</span>
                <span className="shrink-0">{item.available ? "Available" : item.reason}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            Full Name *
          </label>
          <input
            type="text"
            name="customer_name"
            value={form.customer_name}
            onChange={handleChange}
            required
            placeholder="Your full name"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-gold-400 outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            Phone Number *
          </label>
          <input
            type="tel"
            name="phone"
            value={form.phone}
            onChange={handleChange}
            required
            placeholder="+91 98765 43210"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-gold-400 outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            Email Address
          </label>
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-gold-400 outline-none"
          />
        </div>
      </div>

      {selectedSlug === "convention-hall" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Expected Guest Count
            </label>
            <input
              type="number"
              min="1"
              name="expected_guests"
              value={form.expected_guests}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-gold-400 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Additional Requirements
            </label>
            <input
              type="text"
              name="additional_requirements"
              value={form.additional_requirements}
              onChange={handleChange}
              placeholder="Catering, decor, AV setup..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-gold-400 outline-none"
            />
          </div>
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
          Special Instructions / Requests
        </label>
        <textarea
          rows="2"
          name="special_instructions"
          value={form.special_instructions}
          onChange={handleChange}
          placeholder="Tell us about preferences, timings, or bespoke requests..."
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-gold-400 outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-gradient-to-r from-gold-400 to-gold-500 text-navy-950 font-semibold text-sm shadow-lg hover:from-gold-300 hover:to-gold-400 transition disabled:opacity-60"
      >
        <CalendarCheck className="w-4 h-4" />
        {submitting ? "Submitting Inquiry..." : "Submit Booking Inquiry"}
      </button>
    </form>
  );
}
