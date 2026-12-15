import { useEffect, useState } from "react";
import { Building2, MapPin, Sparkles, Users } from "lucide-react";
import Hero from "../components/public/Hero";
import InquiryForm from "../components/public/InquiryForm";
import LoadingSpinner from "../components/common/LoadingSpinner";
import { useSiteConfig } from "../context/SiteConfigContext";
import { getMediaUrl } from "../services/api";
import { publicService } from "../services/publicService";
import conventionCover from "../convention/entranceouter.jpg";

const FALLBACK_HALL = conventionCover;

export default function ConventionHall() {
  const { formatMoney } = useSiteConfig();
  const [halls, setHalls] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedHallId, setSelectedHallId] = useState("");
  const [selectedPropertyId, setSelectedPropertyId] = useState("");

  useEffect(() => {
    Promise.all([
      publicService.getHalls(),
      publicService.getGallery({ business_category__slug: "convention-hall" }),
    ])
      .then(([hData, gData]) => {
        setHalls(hData);
        setGallery(gData);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <Hero
        badge="Convention Hall & Events"
        heading="Grand Venues Crafted for Milestone Celebrations"
        subheading="Host weddings, receptions, corporate summits, and gala dinners in architecturally distinguished banquet spaces."
        image={halls[0]?.featured_image || gallery[0]?.image}
        fallbackImage={FALLBACK_HALL}
        ctaText="Inquire for Dates"
        ctaHref="#hall-inquiry"
      />

      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="mb-10">
          <p className="text-xs uppercase tracking-[0.25em] text-gold-600 font-semibold">
            Our Venues
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-navy-900 mt-1">
            Signature Halls &amp; Capacities
          </h2>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading convention halls..." />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {halls.map((hall) => (
              <div
                key={hall.id}
                className="bg-white rounded-2xl overflow-hidden shadow-md border border-slate-200 flex flex-col"
              >
                <div className="h-64 bg-navy-900 relative overflow-hidden">
                  <img
                    src={getMediaUrl(hall.featured_image, FALLBACK_HALL)}
                    alt={hall.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-4 right-4 bg-navy-950/90 text-gold-300 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-gold-400/30">
                    {formatMoney(hall.base_price)} /{" "}
                    {hall.pricing_unit === "PER_DAY"
                      ? "day"
                      : hall.pricing_unit === "PER_HOUR"
                      ? "hour"
                      : "event"}
                  </div>
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-gold-600 font-semibold uppercase tracking-wider">
                      <MapPin className="w-3.5 h-3.5" /> {hall.property_name} ({hall.property_city})
                    </div>
                    <h3 className="font-serif text-2xl font-bold text-navy-900 mt-1">
                      {hall.name}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {hall.description}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-4 text-xs font-medium text-navy-800">
                      <span className="inline-flex items-center gap-1.5 bg-ivory-100 px-3 py-1.5 rounded-lg">
                        <Users className="w-4 h-4 text-gold-500" />
                        Up to {hall.capacity} Guests
                      </span>
                      {hall.area_sqft && (
                        <span className="inline-flex items-center gap-1.5 bg-ivory-100 px-3 py-1.5 rounded-lg">
                          <Building2 className="w-4 h-4 text-gold-500" />
                          {hall.area_sqft.toLocaleString()} sq. ft.
                        </span>
                      )}
                    </div>

                    {hall.facilities_summary && (
                      <p className="mt-4 text-xs text-slate-600 flex items-start gap-2">
                        <Sparkles className="w-4 h-4 text-gold-500 shrink-0 mt-0.5" />
                        <span>
                          <strong>Facilities:</strong> {hall.facilities_summary}
                        </span>
                      </p>
                    )}

                    {Array.isArray(hall.event_types) && hall.event_types.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {hall.event_types.map((ev, i) => (
                          <span
                            key={i}
                            className="px-2.5 py-0.5 rounded-full text-[11px] bg-navy-900/5 text-navy-800 border border-navy-900/10"
                          >
                            {ev}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <a
                    href="#hall-inquiry"
                    onClick={() => {
                      setSelectedPropertyId(String(hall.property));
                      setSelectedHallId(String(hall.id));
                    }}
                    className="inline-flex justify-center items-center py-2.5 px-5 rounded-full bg-navy-900 text-gold-300 font-semibold text-sm hover:bg-navy-800 transition"
                  >
                    Request Booking Inquiry
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {gallery.length > 0 && (
        <section className="bg-slate-50/70 border-y border-slate-200/70 py-14 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <h3 className="font-serif text-2xl font-bold text-navy-900 mb-6">
              Convention Hall Gallery
            </h3>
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
          </div>
        </section>
      )}

      <section id="hall-inquiry" className="py-16 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        <InquiryForm
          defaultBusinessSlug="convention-hall"
          lockBusiness
          preselectedPropertyId={selectedPropertyId}
          preselectedHallId={selectedHallId}
        />
      </section>
    </div>
  );
}
