import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { getMediaUrl } from "../../services/api";
import fallbackHeroImg from "../../convention/entranceouter.jpg";

const FALLBACK_HERO = fallbackHeroImg;

export default function Hero({
  heading,
  subheading,
  image,
  fallbackImage = FALLBACK_HERO,
  ctaText = "Book Your Experience",
  ctaHref = "/properties",
  badge = "Luxury Hospitality Group",
}) {
  const bg = getMediaUrl(image, fallbackImage);
  const isInternalRoute = ctaHref?.startsWith("/");

  return (
    <section className="relative min-h-[70vh] flex items-center bg-white text-navy-900 overflow-hidden border-b border-slate-200/70">
      <img
        src={bg}
        alt={heading}
        className="absolute inset-0 w-full h-full object-cover opacity-85 scale-105 transition-transform duration-1000"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-white via-white/90 to-white/30" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 w-full">
        <div className="max-w-3xl">
          <span className="inline-block px-4 py-1.5 rounded-full border border-gold-400/50 bg-white/90 text-gold-600 text-xs font-semibold uppercase tracking-[0.25em] mb-5 shadow-sm">
            {badge}
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight text-navy-900">
            {heading}
          </h1>
          <p className="mt-5 text-lg sm:text-xl text-slate-700 leading-relaxed max-w-2xl">
            {subheading}
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            {isInternalRoute ? (
              <Link
                to={ctaHref}
                className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-navy-900 text-gold-300 font-bold text-base shadow-xl hover:bg-navy-800 hover:scale-[1.02] transition"
              >
                {ctaText}
                <ArrowRight className="w-5 h-5" />
              </Link>
            ) : (
              <a
                href={ctaHref}
                className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-navy-900 text-gold-300 font-bold text-base shadow-xl hover:bg-navy-800 hover:scale-[1.02] transition"
              >
                {ctaText}
                <ArrowRight className="w-5 h-5" />
              </a>
            )}
            <a
              href="#businesses"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-white/95 backdrop-blur-md border-2 border-gold-500 text-navy-900 hover:bg-gold-400 hover:text-navy-950 hover:border-gold-400 font-semibold text-base shadow-lg transition"
            >
              Explore Experiences
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
