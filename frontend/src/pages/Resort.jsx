import { useEffect, useState } from "react";
import { Sparkles, Trees, UtensilsCrossed, Waves } from "lucide-react";
import Hero from "../components/public/Hero";
import InquiryForm from "../components/public/InquiryForm";
import LoadingSpinner from "../components/common/LoadingSpinner";
import { useSiteConfig } from "../context/SiteConfigContext";
import { getMediaUrl } from "../services/api";
import { publicService } from "../services/publicService";
import resortCover from "../resort/outer.jpg";

const FALLBACK_RESORT = resortCover;

const TAG_ICONS = {
  POOL: Waves,
  RESTAURANT: UtensilsCrossed,
  EVENT_SPACE: Trees,
  ACTIVITY: Sparkles,
};

export default function Resort() {
  const { formatMoney } = useSiteConfig();
  const [resortData, setResortData] = useState(null);
  const [gallery, setGallery] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [selectedPropertyId, setSelectedPropertyId] = useState("");

  useEffect(() => {
    Promise.all([
      publicService.getResorts(),
      publicService.getGallery({ business_category__slug: "resort" }),
    ])
      .then(([res, gal]) => {
        setResortData(res);
        setGallery(gal);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <Hero
        badge="Luxury Resort"
        heading="Sanctuary of Serenity, Dining & Leisure"
        subheading={
          resortData?.business?.description ||
          "Unwind across landscaped grounds featuring infinity pools, fine dining, open-air event lawns, and private pool villas."
        }
        image={resortData?.business?.hero_image || gallery[0]?.image}
        fallbackImage={FALLBACK_RESORT}
        ctaText="Inquire for Resort Stay"
        ctaHref="#resort-inquiry"
      />

      {loading ? (
        <LoadingSpinner label="Loading resort experiences..." />
      ) : (
        <>
          <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
            <div className="mb-10">
              <p className="text-xs uppercase tracking-[0.25em] text-gold-600 font-semibold">
                Resort Experiences
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-navy-900 mt-1">
                Pools, Dining, Event Lawns &amp; Activities
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {resortData?.facilities?.map((fac) => {
                const Icon = TAG_ICONS[fac.category_tag] || Sparkles;
                return (
                  <div
                    key={fac.id}
                    className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hover:border-gold-400 transition"
                  >
                    <div className="w-12 h-12 rounded-xl bg-navy-900 text-gold-400 flex items-center justify-center mb-4">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] uppercase tracking-wider text-gold-600 font-semibold">
                      {fac.property_name}
                    </span>
                    <h3 className="font-serif text-xl font-semibold text-navy-900 mt-1">
                      {fac.name}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                      {fac.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {resortData?.accommodations?.length > 0 && (
            <section className="bg-slate-50/70 border-y border-slate-200/70 py-16 px-4 sm:px-6 lg:px-8">
              <div className="max-w-7xl mx-auto">
                <h2 className="font-serif text-3xl font-bold text-navy-900 mb-8">
                  Resort Accommodations &amp; Villas
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {resortData.accommodations.map((acc) => (
                    <div
                      key={acc.id}
                      className="bg-white rounded-2xl overflow-hidden shadow-md border border-slate-200 flex flex-col sm:flex-row"
                    >
                      <img
                        src={getMediaUrl(acc.featured_image, FALLBACK_RESORT)}
                        alt={acc.name}
                        className="w-full sm:w-52 h-56 sm:h-auto object-cover"
                      />
                      <div className="p-6 flex-1 flex flex-col justify-between">
                        <div>
                          <span className="text-xs uppercase tracking-wider text-gold-600 font-semibold">
                            {acc.property_name}
                          </span>
                          <h3 className="font-serif text-2xl font-bold text-navy-900 mt-1">
                            {acc.name}
                          </h3>
                          <p className="mt-2 text-sm text-slate-600">{acc.description}</p>
                          <p className="mt-3 text-xs text-slate-500">
                            Max {acc.max_adults} Adults, {acc.max_children} Children •{" "}
                            {acc.active_rooms_count} Villa(s)
                          </p>
                        </div>
                        <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                          <span className="font-serif text-lg font-bold text-navy-900">
                            {formatMoney(acc.base_price_per_night)}{" "}
                            <span className="text-xs font-sans font-normal text-slate-500">
                              / night
                            </span>
                          </span>
                          <a
                            href="#resort-inquiry"
                            onClick={() => {
                              setSelectedPropertyId(String(acc.property));
                              setSelectedCategoryId(String(acc.id));
                            }}
                            className="text-xs font-semibold text-gold-600 hover:text-gold-500"
                          >
                            Inquire &rarr;
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {gallery.length > 0 && (
            <section className="py-14 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
              <h3 className="font-serif text-2xl font-bold text-navy-900 mb-6">
                Resort Gallery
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
            </section>
          )}
        </>
      )}

      <section id="resort-inquiry" className="py-16 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        <InquiryForm
          defaultBusinessSlug="resort"
          lockBusiness
          preselectedPropertyId={selectedPropertyId}
          preselectedRoomCategoryId={selectedCategoryId}
        />
      </section>
    </div>
  );
}
