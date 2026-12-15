import { useEffect, useState } from "react";
import { CheckCircle, Search } from "lucide-react";
import BusinessSelector from "../components/admin/BusinessSelector";
import LoadingSpinner from "../components/common/LoadingSpinner";
import Modal from "../components/common/Modal";
import StatusBadge from "../components/common/StatusBadge";
import { useSiteConfig } from "../context/SiteConfigContext";
import { extractApiError } from "../services/api";
import { bookingService } from "../services/bookingService";
import { paymentService } from "../services/paymentService";

export default function InquiryManagement() {
  const { businesses } = useSiteConfig();
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [businessFilter, setBusinessFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  // Convert modal
  const [convertTarget, setConvertTarget] = useState(null);
  const [convertError, setConvertError] = useState("");
  const [converting, setConverting] = useState(false);
  const [convertRoomsList, setConvertRoomsList] = useState([]);
  const [convertForm, setConvertForm] = useState({
    rooms: [],
    rooms_count: 1,
    total_amount: "",
    is_temporary_hold: false,
  });

  const loadInquiries = () => {
    setLoading(true);
    setError("");
    const params = {};
    if (businessFilter) params.business_category__slug = businessFilter;
    if (statusFilter) params.status = statusFilter;
    if (search.trim()) params.search = search.trim();
    bookingService
      .getInquiries(params)
      .then((res) => setInquiries(res.results || res))
      .catch((err) => setError(extractApiError(err, "Failed to load inquiries.")))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadInquiries();
  }, [businessFilter, statusFilter]);

  const handleStatusChange = async (id, newStatus) => {
    setError("");
    try {
      await bookingService.updateInquiry(id, { status: newStatus });
      loadInquiries();
    } catch (err) {
      setError(extractApiError(err, "Failed to update inquiry status."));
    }
  };

  const openConvertModal = async (inq) => {
    setError("");
    setConvertError("");
    setConvertRoomsList([]);
    setConvertTarget(inq);
    setConvertForm({
      rooms: inq.rooms || [],
      rooms_count: inq.rooms?.length || inq.rooms_required || 1,
      total_amount: "",
      is_temporary_hold: false,
    });
    if (inq.business_slug === "rooms") {
      try {
        const res = await paymentService.getAdminRooms({
          property: inq.property,
          room_category__business_category__slug: "rooms",
        });
        setConvertRoomsList(res.results || res);
      } catch {
        setConvertRoomsList([]);
      }
    }
  };

  const toggleConvertRoom = (roomId) => {
    setConvertForm((prev) => {
      const next = prev.rooms.includes(roomId)
        ? prev.rooms.filter((id) => id !== roomId)
        : [...prev.rooms, roomId];
      return {
        ...prev,
        rooms: next,
        rooms_count: Math.max(1, next.length),
      };
    });
  };

  const handleConvertSubmit = async (e) => {
    e.preventDefault();
    setConvertError("");
    if (
      convertTarget.business_slug === "rooms" &&
      convertRoomsList.length > 0 &&
      convertForm.rooms.length === 0
    ) {
      setConvertError("Please select at least one room (101–108).");
      return;
    }
    setConverting(true);
    try {
      const payload = {
        rooms_count: convertForm.rooms.length || Number(convertForm.rooms_count || 1),
        is_temporary_hold: convertForm.is_temporary_hold,
      };
      if (convertTarget.business_slug === "rooms" && convertForm.rooms.length > 0) {
        payload.rooms = convertForm.rooms;
      }
      if (convertForm.total_amount !== "")
        payload.total_amount = convertForm.total_amount;

      await bookingService.convertInquiry(convertTarget.id, payload);
      setConvertTarget(null);
      loadInquiries();
    } catch (err) {
      setConvertError(extractApiError(err, "Cannot convert inquiry — check availability."));
    } finally {
      setConverting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-navy-900">
          Inquiry Management
        </h1>
        <p className="text-sm text-slate-500">
          Review customer inquiries, verify availability, and convert approved requests into bookings.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
        <BusinessSelector value={businessFilter} onChange={setBusinessFilter} />

        <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-100">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">All Statuses</option>
            <option value="NEW">New</option>
            <option value="CONTACTED">Contacted</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="CONVERTED">Converted to Booking</option>
          </select>

          <div className="flex items-center gap-2 ml-auto">
            <input
              placeholder="Search customer, phone, code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && loadInquiries()}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm w-60"
            />
            <button
              onClick={loadInquiries}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading inquiries..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Code</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Business &amp; Property</th>
                  <th className="px-5 py-3">Requested Dates</th>
                  <th className="px-5 py-3">Details</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inquiries.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="px-5 py-8 text-center text-slate-500">
                      No inquiries found for the selected filters.
                    </td>
                  </tr>
                ) : (
                  inquiries.map((inq) => (
                  <tr key={inq.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4 font-mono text-xs font-semibold">
                      {inq.inquiry_code}
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-navy-900">{inq.customer_name}</p>
                      <p className="text-xs text-slate-500">
                        {inq.phone} {inq.email ? `• ${inq.email}` : ""}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium">{inq.business_name}</p>
                      <p className="text-xs text-slate-500">{inq.property_name}</p>
                    </td>
                    <td className="px-5 py-4 text-xs">
                      {inq.event_date ? (
                        <div>
                          <p className="font-medium">{inq.event_date}</p>
                          <p className="text-slate-500">
                            {inq.event_start_time || "Full"} - {inq.event_end_time || "Day"}
                          </p>
                        </div>
                      ) : (
                        <div>
                          <p className="font-medium">In: {inq.check_in_date}</p>
                          <p className="text-slate-500">Out: {inq.check_out_date}</p>
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-600">
                      {inq.business_slug === "convention-hall"
                        ? `${inq.event_type || "Event"} (${inq.expected_guests} guests)`
                        : `${inq.rooms_required} room(s) • ${inq.adults}A/${inq.children}C`}
                      {inq.room_numbers?.length > 0 && (
                        <p className="font-mono text-[11px] font-semibold text-navy-900 mt-0.5">
                          Rooms: {inq.room_numbers.join(", ")}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <select
                        value={inq.status}
                        disabled={inq.status === "CONVERTED"}
                        onChange={(e) => handleStatusChange(inq.id, e.target.value)}
                        className="rounded-lg border border-slate-300 px-2 py-1 text-xs bg-white"
                      >
                        <option value="NEW">New</option>
                        <option value="CONTACTED">Contacted</option>
                        <option value="PENDING">Pending</option>
                        <option value="APPROVED">Approved</option>
                        <option value="REJECTED">Rejected</option>
                        <option value="CONVERTED">Converted</option>
                      </select>
                      <div className="mt-1">
                        <StatusBadge status={inq.status} />
                      </div>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {inq.status !== "CONVERTED" && inq.status !== "REJECTED" ? (
                        <button
                          onClick={() => openConvertModal(inq)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 text-gold-300 text-xs font-semibold hover:bg-navy-800"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          Convert to Booking
                        </button>
                      ) : inq.converted_booking_code ? (
                        <span className="font-mono text-xs text-purple-700 font-semibold">
                          {inq.converted_booking_code}
                        </span>
                      ) : null}
                    </td>
                  </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Convert Inquiry to Booking Modal */}
      <Modal
        isOpen={Boolean(convertTarget)}
        onClose={() => setConvertTarget(null)}
        title={`Convert ${convertTarget?.inquiry_code || ""} to Booking`}
      >
        {convertTarget && (
          <form onSubmit={handleConvertSubmit} className="space-y-4">
            {convertError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
                {convertError}
              </div>
            )}
            <div className="bg-ivory-100 rounded-xl p-3 text-xs text-navy-900">
              <strong>{convertTarget.customer_name}</strong> ({convertTarget.phone}) •{" "}
              {convertTarget.business_name} at {convertTarget.property_name}
            </div>

            {convertTarget.business_slug !== "convention-hall" && (
              <div className="space-y-3">
                {convertTarget.business_slug === "rooms" && convertRoomsList.length > 0 && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold uppercase text-slate-600">
                      Select Rooms ({convertRoomsList[0]?.room_number} –{" "}
                      {convertRoomsList[convertRoomsList.length - 1]?.room_number}) *
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {convertRoomsList.map((rm) => {
                        const active = convertForm.rooms.includes(rm.id);
                        const disabled = rm.status !== "AVAILABLE";
                        return (
                          <button
                            type="button"
                            key={rm.id}
                            disabled={disabled}
                            onClick={() => toggleConvertRoom(rm.id)}
                            className={`p-2 rounded-xl border text-left text-xs transition ${
                              active
                                ? "bg-navy-900 text-gold-300 border-navy-900"
                                : disabled
                                ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
                                : "bg-ivory-100 text-navy-900 border-slate-200 hover:border-gold-400"
                            }`}
                          >
                            <p className="font-mono font-bold">Room {rm.room_number}</p>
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
                  <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                    Number of Rooms
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={convertForm.rooms.length || convertForm.rooms_count}
                    readOnly={
                      convertTarget.business_slug === "rooms" && convertRoomsList.length > 0
                    }
                    onChange={(e) =>
                      setConvertForm({ ...convertForm, rooms_count: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm read-only:bg-slate-50"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                Agreed Total Booking Amount (leave blank to auto-calculate)
              </label>
              <input
                type="number"
                step="0.01"
                value={convertForm.total_amount}
                onChange={(e) =>
                  setConvertForm({ ...convertForm, total_amount: e.target.value })
                }
                placeholder="e.g. 100000.00"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={convertForm.is_temporary_hold}
                onChange={(e) =>
                  setConvertForm({
                    ...convertForm,
                    is_temporary_hold: e.target.checked,
                  })
                }
              />
              Mark as Temporary Hold
            </label>

            <button
              type="submit"
              disabled={converting}
              className="w-full py-2.5 rounded-full bg-navy-900 text-gold-300 font-semibold text-sm disabled:opacity-60"
            >
              {converting ? "Converting..." : "Verify Availability & Confirm Booking"}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
