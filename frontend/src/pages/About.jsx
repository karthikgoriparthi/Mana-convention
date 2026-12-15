import { useEffect, useState } from "react";
import { Award, CheckCircle2, Compass, HeartHandshake } from "lucide-react";
import { useSiteConfig } from "../context/SiteConfigContext";
import { getMediaUrl } from "../services/api";
import { publicService } from "../services/publicService";
import insideImg from "../resort/inside.jpg";

export default function About() {
  const { siteConfig } = useSiteConfig();
  const [amenities, setAmenities] = useState([]);

  useEffect(() => {
    publicService.getAmenities().then(setAmenities).catch(() => setAmenities([]));
  }, []);

  const pillars = siteConfig?.why_choose_us?.length
    ? siteConfig.why_choose_us
    : [
        "Dedicated management for Convention Hall, Resort & Rooms",
        "Multi-property locations tailored for weddings, retreats & corporate stays",
        "Transparent inquiry workflow, verified availability & attentive personal care",
      ];

  return (
    <div>
      <section className="bg-gradient-to-b from-slate-50 to-white border-b border-slate-200/80 text-navy-900 py-16 px-4 sm:px-6 lg:px-8 text-center">
        <div className="max-w-3xl mx-auto">
          <p className="text-xs uppercase tracking-[0.25em] text-gold-600 font-semibold">
            Our Story
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-bold text-navy-900 mt-3">
            {siteConfig?.about_heading || "A Legacy of Warmth, Craftsmanship & Distinction"}
          </h1>
          <p className="mt-5 text-slate-600 text-lg leading-relaxed">
            {siteConfig?.about_intro}
          </p>
        </div>
      </section>

      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="rounded-2xl overflow-hidden shadow-xl">
          <img
            src={getMediaUrl(siteConfig?.about_image, insideImg)}
            alt="Hospitality Heritage"
            className="w-full h-96 object-cover"
          />
        </div>
        <div className="space-y-6">
          <div>
            <h2 className="font-serif text-3xl font-bold text-navy-900">Business History</h2>
            <p className="mt-3 text-slate-600 leading-relaxed">{siteConfig?.about_history}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
              <Compass className="w-7 h-7 text-gold-500 mb-3" />
              <h3 className="font-serif text-xl font-semibold text-navy-900">Our Vision</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {siteConfig?.about_vision}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
              <HeartHandshake className="w-7 h-7 text-gold-500 mb-3" />
              <h3 className="font-serif text-xl font-semibold text-navy-900">Our Mission</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {siteConfig?.about_mission}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-slate-50/70 border-y border-slate-200/70 py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <div className="flex items-center gap-2 text-gold-600 text-xs uppercase tracking-[0.2em] font-semibold">
              <Award className="w-4 h-4" /> Why Choose Us
            </div>
            <h2 className="font-serif text-3xl font-bold text-navy-900 mt-2">
              The {siteConfig?.brand_name} Difference
            </h2>
            <ul className="mt-6 space-y-4">
              {pillars.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3 bg-white p-4 rounded-xl border border-slate-200">
                  <CheckCircle2 className="w-5 h-5 text-gold-500 shrink-0 mt-0.5" />
                  <span className="text-sm text-navy-900">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="font-serif text-3xl font-bold text-navy-900 mb-6">
              Facilities &amp; Amenities
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {amenities.map((am) => (
                <div key={am.id} className="bg-white p-5 rounded-xl border border-slate-200">
                  <h4 className="font-serif font-semibold text-navy-900">{am.name}</h4>
                  <p className="text-xs text-slate-600 mt-1">{am.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
