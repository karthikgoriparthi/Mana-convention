import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, MapPin, Phone, Mail, Quote, Sparkles, Star } from "lucide-react";
import Hero from "../components/public/Hero";
import BusinessCard from "../components/public/BusinessCard";
import { useSiteConfig } from "../context/SiteConfigContext";
import { getMediaUrl } from "../services/api";
import { publicService } from "../services/publicService";
import entranceouter from "../convention/entranceouter.jpg"
import outer from "../resort/outer.jpg"
import inside from "../resort/inside.jpg"
import roomsImg from "../resort/rooms.jpg"
const FALLBACK_IMAGES = {
  "convention-hall":
    entranceouter,
  resort:
    outer,
  rooms:
    roomsImg,
};

const ROUTE_MAP = {
  "convention-hall": "/convention-hall",
  resort: "/resort",
  rooms: "/rooms",
};

export default function Home() {
  const { siteConfig, businesses, properties } = useSiteConfig();
  const [amenities, setAmenities] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [testimonials, setTestimonials] = useState([]);

  useEffect(() => {
    Promise.all([
      publicService.getAmenities().catch(() => []),
      publicService.getGallery().catch(() => []),
      publicService.getTestimonials().catch(() => []),
    ]).then(([am, gal, test]) => {
      setAmenities(am);
      setGallery(gal);
      setTestimonials(test);
    });
  }, []);

  const businessCards = businesses.length
    ? businesses
    : [
        {
          id: 1,
          slug: "convention-hall",
          name: "Convention Hall",
          tagline: "Weddings, Galas & Summits",
          description:
            "Pillarless luxury venues with bespoke staging, valet service, and curated dining.",
        },
        {
          id: 2,
          slug: "resort",
          name: "Resort",
          tagline: "Pools, Villas & Retreats",
          description:
            "Tranquil landscaped grounds, horizon swimming pools, fine dining, and private villas.",
        },
        {
          id: 3,
          slug: "rooms",
          name: "Rooms / Accommodation",
          tagline: "Suites & Business Stays",
          description:
            "Thoughtfully appointed rooms and suites across our premier city and estate locations.",
        },
      ];

  return (
    <div>
      {/* 1-3. Hero & Main Introduction */}
      <Hero
        badge={siteConfig?.brand_name || "MANA"}
        heading={siteConfig?.hero_heading}
        subheading={siteConfig?.hero_subheading}
        image={siteConfig?.hero_image || gallery[0]?.image}
        fallbackImage={entranceouter}
        ctaText={siteConfig?.hero_cta_text || "Book Your Experience"}
        ctaHref="/properties"
      />

      {/* 4-7. Explore Our Businesses */}
      <section id="businesses" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs uppercase tracking-[0.25em] text-gold-600 font-semibold">
            Our Three Signature Pillars
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-navy-900 mt-2">
            Explore Our Businesses
          </h2>
          <p className="mt-3 text-slate-600 text-sm sm:text-base">
            Three independently curated hospitality destinations united by an uncompromising standard of service.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {businessCards.map((biz) => (
            <BusinessCard
              key={biz.slug}
              title={biz.name}
              tagline={biz.tagline}
              description={biz.description}
              image={biz.hero_image}
              fallbackImage={FALLBACK_IMAGES[biz.slug]}
              to={ROUTE_MAP[biz.slug] || "/"}
            />
          ))}
        </div>
      </section>

      {/* 8. About Us Section */}
      <section className="bg-slate-50/80 border-y border-slate-200/70 text-navy-900 py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="relative rounded-2xl overflow-hidden shadow-lg border border-slate-200">
            <img
              src={getMediaUrl(
                siteConfig?.about_image,
                inside
              )}
              alt="About Us"
              className="w-full h-96 object-cover"
            />
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-gold-600 font-semibold">
              About Us
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-navy-900 mt-2">
              {siteConfig?.about_heading || "A Legacy of Warmth, Craftsmanship & Distinction"}
            </h2>
            <p className="mt-5 text-slate-700 leading-relaxed">
              {siteConfig?.about_intro}
            </p>
            <p className="mt-4 text-slate-600 text-sm leading-relaxed">
              {siteConfig?.about_history}
            </p>
            <Link
              to="/about"
              className="mt-8 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-navy-900 text-gold-300 hover:bg-navy-800 font-semibold text-sm shadow-sm transition"
            >
              Read Our Story
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 9. Amenities Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs uppercase tracking-[0.25em] text-gold-600 font-semibold">
            Guest Privileges
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-navy-900 mt-2">
            Signature Amenities
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {amenities.map((am) => (
            <div
              key={am.id}
              className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 hover:border-gold-400/60 transition"
            >
              <div className="w-11 h-11 rounded-xl bg-gold-400/15 text-gold-600 border border-gold-400/30 flex items-center justify-center mb-4">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="font-serif text-lg font-semibold text-navy-900">{am.name}</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{am.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 10. Image Gallery Preview */}
      {gallery.length > 0 && (
        <section className="bg-slate-50/70 border-y border-slate-200/70 py-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs uppercase tracking-[0.25em] text-gold-600 font-semibold">
                  Visual Portfolio
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-bold text-navy-900 mt-2">
                  Moments &amp; Spaces
                </h2>
              </div>
              <Link
                to="/gallery"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 hover:text-gold-600"
              >
                View Full Gallery <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {gallery.slice(0, 6).map((img) => (
                <div
                  key={img.id}
                  className="group relative rounded-2xl overflow-hidden h-64 shadow-md bg-navy-900"
                >
                  <img
                    src={getMediaUrl(img.image)}
                    alt={img.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 text-white">
                    <span className="text-[11px] uppercase tracking-widest text-gold-300">
                      {img.business_name}
                    </span>
                    <p className="font-serif text-lg font-semibold">{img.title}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 11. Testimonials */}
      {testimonials.length > 0 && (
        <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs uppercase tracking-[0.25em] text-gold-600 font-semibold">
              Guest Reflections
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-navy-900 mt-2">
              Trusted by Hosts &amp; Travelers
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <div
                key={t.id}
                className="bg-white rounded-2xl p-7 shadow-sm border border-slate-200/80 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <Quote className="w-7 h-7 text-gold-400" />
                    <div className="flex gap-0.5 text-gold-500">
                      {Array.from({ length: t.rating }).map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-current" />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 italic leading-relaxed">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-100">
                  <p className="font-serif font-semibold text-navy-900">{t.customer_name}</p>
                  <p className="text-xs text-slate-500">
                    {t.designation_or_event} {t.business_name ? `• ${t.business_name}` : ""}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 12. Contact Information & Properties */}
      <section className="bg-slate-50/80 border-y border-slate-200/70 text-navy-900 py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1">
              <p className="text-xs uppercase tracking-[0.25em] text-gold-600 font-semibold">
                Destinations &amp; Concierge
              </p>
              <h2 className="font-serif text-3xl font-bold text-navy-900 mt-2">Connect With Us</h2>
              <div className="mt-6 space-y-3 text-sm text-slate-700">
                <p className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-gold-600" />
                  {siteConfig?.primary_phone}
                </p>
                <p className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-gold-600" />
                  {siteConfig?.primary_email}
                </p>
              </div>
              <Link
                to="/contact"
                className="mt-6 inline-flex items-center gap-1.5 text-sm text-navy-900 hover:text-gold-600 font-semibold"
              >
                View All Property Locations &amp; Maps <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {properties.slice(0, 2).map((prop) => (
              <Link
                key={prop.id}
                to={`/properties/${prop.slug}`}
                className="block bg-white hover:shadow-md rounded-2xl p-6 border border-slate-200 hover:border-gold-400 transition"
              >
                <div className="flex items-center gap-2 text-gold-600 text-xs uppercase tracking-wider font-semibold">
                  <MapPin className="w-4 h-4" /> {prop.city}
                </div>
                <h3 className="font-serif text-xl font-semibold text-navy-900 mt-1">{prop.name}</h3>
                <p className="mt-2 text-sm text-slate-600">{prop.address}</p>
                <p className="mt-3 text-xs text-slate-500">
                  {prop.phone} • {prop.email}
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {prop.property_businesses?.map((pb) => (
                    <span
                      key={pb.id}
                      className="px-2.5 py-0.5 rounded-full bg-gold-400/15 border border-gold-400/30 text-[11px] font-medium text-navy-900"
                    >
                      {pb.business_name}
                    </span>
                  ))}
                </div>
                <p className="mt-4 text-xs font-semibold text-gold-600 inline-flex items-center gap-1">
                  View Property Details &amp; Book <ArrowRight className="w-3.5 h-3.5" />
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 13. Booking Inquiry Call-to-Action (Routes to Property Details) */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto text-center">
        <div className="bg-white rounded-3xl p-10 sm:p-14 shadow-xl border border-gold-400/30">
          <p className="text-xs uppercase tracking-[0.25em] text-gold-600 font-semibold">
            Begin Your Reservation
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-navy-900 mt-2">
            Explore Our Properties to Check Availability &amp; Book
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 max-w-2xl mx-auto">
            Choose a property location to view its dedicated halls, resort amenities, room categories, and submit a booking inquiry.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              to="/properties"
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-gradient-to-r from-gold-400 to-gold-500 text-navy-950 font-semibold text-sm shadow-lg hover:from-gold-300 hover:to-gold-400 transition"
            >
              Browse Properties &amp; Book <ArrowRight className="w-4 h-4" />
            </Link>
            {properties.map((prop) => (
              <Link
                key={prop.id}
                to={`/properties/${prop.slug}`}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-navy-900/20 text-navy-900 hover:border-gold-500 hover:text-gold-600 font-medium text-sm transition"
              >
                {prop.name} ({prop.city})
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
