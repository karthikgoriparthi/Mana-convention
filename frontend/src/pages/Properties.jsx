import { Link } from "react-router-dom";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";
import { useSiteConfig } from "../context/SiteConfigContext";
import { getMediaUrl } from "../services/api";
import outerImg from "../resort/outer.jpg";

const FALLBACK_PROP = outerImg;

export default function Properties() {
  const { properties } = useSiteConfig();

  return (
    <div>
      <section className="bg-gradient-to-b from-slate-50 to-white border-b border-slate-200/80 text-navy-900 py-14 px-4 sm:px-6 lg:px-8 text-center">
        <p className="text-xs uppercase tracking-[0.25em] text-gold-600 font-semibold">
          Destinations &amp; Venues
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-navy-900 mt-2">
          Our Properties &amp; Locations
        </h1>
        <p className="mt-3 text-slate-600 text-sm sm:text-base max-w-2xl mx-auto">
          Select a property below to explore its full facilities, halls, rooms, and submit a booking inquiry.
        </p>
      </section>

      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        {properties.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 text-slate-500">
            No active properties found yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {properties.map((prop) => (
              <div
                key={prop.id}
                className="bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-xl border border-slate-200 transition flex flex-col"
              >
                <div className="h-64 bg-navy-900 relative overflow-hidden">
                  <img
                    src={getMediaUrl(prop.featured_image, FALLBACK_PROP)}
                    alt={prop.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 text-white">
                    <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest text-gold-300 font-semibold">
                      <MapPin className="w-3.5 h-3.5" /> {prop.city}
                      {prop.state ? `, ${prop.state}` : ""}
                    </span>
                    <h2 className="font-serif text-2xl font-bold mt-1">{prop.name}</h2>
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between space-y-5">
                  <div className="space-y-3">
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {prop.description || "Curated hospitality estate offering dedicated spaces and guest services."}
                    </p>
                    <div className="text-xs text-slate-600 space-y-1.5 pt-2 border-t border-slate-100">
                      <p className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-gold-500 shrink-0 mt-0.5" />
                        <span>
                          {prop.address}, {prop.city} {prop.postal_code}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-gold-500 shrink-0" />
                        <span>{prop.phone}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Mail className="w-4 h-4 text-gold-500 shrink-0" />
                        <span>{prop.email}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {prop.property_businesses?.map((pb) => (
                        <span
                          key={pb.id}
                          className="px-3 py-1 rounded-full text-xs font-medium bg-navy-900 text-gold-300"
                        >
                          {pb.business_name}
                        </span>
                      ))}
                    </div>
                  </div>

                  <Link
                    to={`/properties/${prop.slug}`}
                    className="inline-flex items-center justify-center gap-2 py-3 px-6 rounded-full bg-gradient-to-r from-gold-400 to-gold-500 text-navy-950 font-semibold text-sm shadow hover:from-gold-300 hover:to-gold-400 transition"
                  >
                    View Property Details &amp; Book
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
