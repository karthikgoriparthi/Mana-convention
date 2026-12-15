import { useEffect, useState } from "react";
import { BedDouble, CheckCircle2, MapPin, Users } from "lucide-react";
import Hero from "../components/public/Hero";
import InquiryForm from "../components/public/InquiryForm";
import LoadingSpinner from "../components/common/LoadingSpinner";
import { useSiteConfig } from "../context/SiteConfigContext";
import { getMediaUrl } from "../services/api";
import { publicService } from "../services/publicService";
import roomsCover from "../resort/rooms.jpg";

const FALLBACK_ROOM = roomsCover;

export default function Rooms() {
  const { formatMoney, properties } = useSiteConfig();
  const roomProperties = properties.filter((p) =>
    p.property_businesses?.some(
      (pb) => pb.business_slug === "rooms" && pb.is_active
    )
  );
  const [categories, setCategories] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [propertyFilter, setPropertyFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [selectedPropertyId, setSelectedPropertyId] = useState("");

  useEffect(() => {
    setLoading(true);
    Promise.all([
      publicService.getRoomCategories({
        business_category__slug: "rooms",
        ...(propertyFilter ? { property: propertyFilter } : {}),
      }),
      publicService.getGallery({ business_category__slug: "rooms" }).catch(() => []),
    ])
      .then(([catData, galData]) => {
        setCategories(catData);
        setGallery(galData);
      })
      .finally(() => setLoading(false));
  }, [propertyFilter]);

  return (
    <div>
      <Hero
        badge="Rooms & Accommodation"
        heading="Restorative Suites & Refined Comfort"
        subheading="Thoughtfully designed rooms and executive suites across our properties, tailored for serene leisure and business travel."
        image={categories[0]?.featured_image || gallery[0]?.image}
        fallbackImage={FALLBACK_ROOM}
        ctaText="Check Room Availability"
        ctaHref="#rooms-inquiry"
      />

      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-gold-600 font-semibold">
              Accommodations
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-navy-900 mt-1">
              Room Categories &amp; Suites
            </h2>
          </div>

          <select
            value={propertyFilter}
            onChange={(e) => setPropertyFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm focus:ring-2 focus:ring-gold-400 outline-none"
          >
            <option value="">All Room Locations</option>
            {roomProperties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.city})
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading rooms..." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="bg-white rounded-2xl overflow-hidden shadow-md border border-slate-200 flex flex-col"
              >
                <div className="h-56 bg-navy-900 relative">
                  <img
                    src={getMediaUrl(cat.featured_image, FALLBACK_ROOM)}
                    alt={cat.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 right-3 bg-navy-950/90 text-gold-300 px-3 py-1 rounded-full text-xs font-semibold">
                    {formatMoney(cat.base_price_per_night)} / night
                  </span>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs text-gold-600 font-semibold uppercase tracking-wider">
                      <MapPin className="w-3.5 h-3.5" /> {cat.property_name} ({cat.property_city})
                    </div>
                    <h3 className="font-serif text-2xl font-bold text-navy-900 mt-1">
                      {cat.name}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600">{cat.description}</p>

                    <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-navy-800">
                      <div className="flex items-center gap-1.5 bg-ivory-100 px-2.5 py-1.5 rounded-lg">
                        <Users className="w-3.5 h-3.5 text-gold-500" />
                        {cat.max_adults} Adults, {cat.max_children} Child
                      </div>
                      <div className="flex items-center gap-1.5 bg-ivory-100 px-2.5 py-1.5 rounded-lg">
                        <BedDouble className="w-3.5 h-3.5 text-gold-500" />
                        {cat.active_rooms_count} Room(s)
                      </div>
                    </div>

                    {cat.facilities_summary && (
                      <p className="mt-3 text-xs text-slate-600 flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        {cat.facilities_summary}
                      </p>
                    )}
                  </div>

                  <a
                    href="#rooms-inquiry"
                    onClick={() => {
                      setSelectedPropertyId(String(cat.property));
                      setSelectedCategoryId(String(cat.id));
                    }}
                    className="inline-flex justify-center items-center py-2.5 px-5 rounded-full bg-navy-900 text-gold-300 font-semibold text-sm hover:bg-navy-800 transition"
                  >
                    Inquire About This Room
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
              Rooms Gallery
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

      <section id="rooms-inquiry" className="py-16 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        <InquiryForm
          defaultBusinessSlug="rooms"
          lockBusiness
          preselectedPropertyId={selectedPropertyId}
          preselectedRoomCategoryId={selectedCategoryId}
        />
      </section>
    </div>
  );
}
