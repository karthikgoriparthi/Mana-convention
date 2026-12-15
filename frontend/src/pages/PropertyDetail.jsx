import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BedDouble,
  Building2,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Users,
} from "lucide-react";
import LoadingSpinner from "../components/common/LoadingSpinner";
import InquiryForm from "../components/public/InquiryForm";
import { useSiteConfig } from "../context/SiteConfigContext";
import { getMediaUrl } from "../services/api";
import { publicService } from "../services/publicService";
import propFallbackImg from "../resort/outer.jpg";
import hallFallbackImg from "../convention/entranceouter.jpg";
import roomFallbackImg from "../resort/rooms.jpg";

const FALLBACK_PROP = propFallbackImg;
const FALLBACK_HALL = hallFallbackImg;
const FALLBACK_ROOM = roomFallbackImg;

export default function PropertyDetail() {
  const { slug } = useParams();
  const { formatMoney } = useSiteConfig();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [selectedBizSlug, setSelectedBizSlug] = useState("");
  const [selectedHallId, setSelectedHallId] = useState("");
  const [selectedRoomCatId, setSelectedRoomCatId] = useState("");

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    publicService
      .getPropertyDetails(slug)
      .then((res) => {
        setData(res);
        const slugs =
          res.property?.property_businesses
            ?.filter((pb) => pb.is_active)
            .map((pb) => pb.business_slug) || [];
        if (slugs.length) {
          setSelectedBizSlug(slugs[0]);
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="py-24">
        <LoadingSpinner label="Loading property details..." />
      </div>
    );
  }

  if (notFound || !data?.property) {
    return (
      <div className="py-24 text-center max-w-xl mx-auto px-4 space-y-4">
        <h1 className="font-serif text-3xl font-bold text-navy-900">
          Property Not Found
        </h1>
        <p className="text-sm text-slate-600">
          The requested property could not be found or is currently inactive.
        </p>
        <Link
          to="/properties"
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-navy-900 text-gold-300 text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" /> Browse All Properties
        </Link>
      </div>
    );
  }

  const { property, halls = [], room_categories = [], gallery = [] } = data;
  const activeBusinesses =
    property.property_businesses?.filter((pb) => pb.is_active) || [];
  const allowedSlugs = activeBusinesses.map((pb) => pb.business_slug);

  return (
    <div>
      {/* Property Hero Banner */}
      <section className="relative min-h-[52vh] flex items-end bg-white text-navy-900 border-b border-slate-200/80">
        <img
          src={getMediaUrl(property.featured_image, FALLBACK_PROP)}
          alt={property.name}
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-white via-white/85 to-white/25" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 w-full">
          <Link
            to="/properties"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-navy-900 hover:text-gold-600 font-semibold mb-4"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> All Properties
          </Link>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-gold-600 font-semibold">
                <MapPin className="w-4 h-4" /> {property.city}
                {property.state ? `, ${property.state}` : ""}
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-bold text-navy-900 mt-2">
                {property.name}
              </h1>
              <p className="mt-3 text-slate-700 max-w-2xl text-sm sm:text-base">
                {property.description}
              </p>
            </div>
            <a
              href="#property-booking"
              className="px-7 py-3.5 rounded-full bg-navy-900 text-gold-300 font-semibold text-sm shadow-xl hover:bg-navy-800 transition"
            >
              Book at This Property
            </a>
          </div>
        </div>
      </section>

      {/* Location, Contact & Operating Businesses */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
          <h2 className="font-serif text-2xl font-bold text-navy-900">
            Property Details &amp; Contact
          </h2>
          <div className="space-y-3 text-sm text-slate-700">
            <p className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-gold-500 shrink-0 mt-1" />
              <span>
                {property.address}, {property.city}, {property.state}{" "}
                {property.postal_code}, {property.country}
              </span>
            </p>
            <p className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-gold-500 shrink-0" />
              <span>{property.phone}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-gold-500 shrink-0" />
              <span>{property.email}</span>
            </p>
          </div>

          <div className="pt-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Businesses Available Here
            </p>
            <div className="flex flex-wrap gap-2">
              {activeBusinesses.map((pb) => (
                <span
                  key={pb.id}
                  className="px-3 py-1 rounded-full text-xs font-semibold bg-navy-900 text-gold-300"
                >
                  {pb.business_name}
                </span>
              ))}
            </div>
          </div>

          {property.google_maps_embed_url && (
            <iframe
              title={`${property.name} Map`}
              src={property.google_maps_embed_url}
              className="w-full h-48 rounded-xl border border-slate-200"
              loading="lazy"
            />
          )}
          {property.google_maps_link && (
            <a
              href={property.google_maps_link}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-600 hover:text-gold-500"
            >
              View on Google Maps <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {/* Property Facilities */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
          <h2 className="font-serif text-2xl font-bold text-navy-900">
            Property Facilities &amp; Highlights
          </h2>
          {property.facilities?.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {property.facilities.map((f) => (
                <div
                  key={f.id}
                  className="p-4 rounded-xl bg-ivory-100 border border-ivory-200 flex items-start gap-3"
                >
                  <Sparkles className="w-5 h-5 text-gold-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-sm text-navy-900">{f.name}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{f.description}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {activeBusinesses.map((pb) => (
                <div
                  key={pb.id}
                  className="p-4 rounded-xl bg-ivory-100 border border-ivory-200"
                >
                  <p className="font-serif text-lg font-semibold text-navy-900">
                    {pb.business_name}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    {pb.custom_description || pb.pricing_summary || "Available for inquiries at this property."}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Convention Halls at this Property */}
      {halls.length > 0 && (
        <section className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <h2 className="font-serif text-3xl font-bold text-navy-900 mb-6">
            Convention Halls at {property.name}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {halls.map((h) => (
              <div
                key={h.id}
                className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-200 flex flex-col sm:flex-row"
              >
                <img
                  src={getMediaUrl(h.featured_image, FALLBACK_HALL)}
                  alt={h.name}
                  className="w-full sm:w-48 h-52 sm:h-auto object-cover"
                />
                <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h3 className="font-serif text-xl font-bold text-navy-900">{h.name}</h3>
                    <p className="text-xs text-slate-600 mt-1">{h.description}</p>
                    <div className="mt-3 flex flex-wrap gap-3 text-xs text-navy-800">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-gold-500" /> {h.capacity} Guests
                      </span>
                      {h.area_sqft && (
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="w-3.5 h-3.5 text-gold-500" />{" "}
                          {h.area_sqft.toLocaleString()} sq. ft.
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="font-serif font-bold text-navy-900">
                      {formatMoney(h.base_price)}
                    </span>
                    <a
                      href="#property-booking"
                      onClick={() => {
                        setSelectedBizSlug("convention-hall");
                        setSelectedHallId(String(h.id));
                      }}
                      className="text-xs font-semibold text-gold-600 hover:underline"
                    >
                      Inquire for This Hall &rarr;
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Rooms & Resort Accommodations at this Property */}
      {room_categories.length > 0 && (
        <section className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <h2 className="font-serif text-3xl font-bold text-navy-900 mb-6">
            Accommodations &amp; Suites at {property.name}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {room_categories.map((cat) => (
              <div
                key={cat.id}
                className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-200 flex flex-col"
              >
                <img
                  src={getMediaUrl(cat.featured_image, FALLBACK_ROOM)}
                  alt={cat.name}
                  className="w-full h-48 object-cover"
                />
                <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <span className="text-[11px] uppercase tracking-wider font-semibold text-gold-600">
                      {cat.business_name}
                    </span>
                    <h3 className="font-serif text-xl font-bold text-navy-900 mt-0.5">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">{cat.description}</p>
                    <p className="text-xs text-slate-500 mt-2 flex items-center gap-1.5">
                      <BedDouble className="w-3.5 h-3.5 text-gold-500" />
                      {cat.active_rooms_count} Room(s) • Max {cat.max_adults}A /{" "}
                      {cat.max_children}C
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="font-serif font-bold text-navy-900">
                      {formatMoney(cat.base_price_per_night)}{" "}
                      <span className="text-xs font-sans font-normal text-slate-500">
                        / night
                      </span>
                    </span>
                    <a
                      href="#property-booking"
                      onClick={() => {
                        setSelectedBizSlug(cat.business_slug);
                        setSelectedRoomCatId(String(cat.id));
                      }}
                      className="text-xs font-semibold text-gold-600 hover:underline"
                    >
                      Inquire &rarr;
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Property Gallery */}
      {gallery.length > 0 && (
        <section className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <h2 className="font-serif text-2xl font-bold text-navy-900 mb-5">
            {property.name} Gallery
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {gallery.map((img) => (
              <img
                key={img.id}
                src={getMediaUrl(img.image)}
                alt={img.title}
                className="rounded-xl h-56 w-full object-cover shadow"
              />
            ))}
          </div>
        </section>
      )}

      {/* Property Booking Inquiry Section (NOT on Home page) */}
      <section
        id="property-booking"
        className="py-16 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto"
      >
        <div className="text-center mb-8">
          <p className="text-xs uppercase tracking-[0.25em] text-gold-600 font-semibold">
            Reserve at {property.name}
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-navy-900 mt-2">
            Property Booking Inquiry
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Check real-time availability and submit a booking inquiry for {property.name}.
          </p>
        </div>

        <InquiryForm
          defaultBusinessSlug={selectedBizSlug || allowedSlugs[0] || "convention-hall"}
          allowedBusinessSlugs={allowedSlugs}
          preselectedPropertyId={property.id}
          lockProperty
          preselectedHallId={selectedHallId}
          preselectedRoomCategoryId={selectedRoomCatId}
        />
      </section>
    </div>
  );
}
