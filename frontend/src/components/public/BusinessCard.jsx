import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { getMediaUrl } from "../../services/api";

export default function BusinessCard({ title, tagline, description, image, fallbackImage, to }) {
  return (
    <div className="group bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-2xl border border-slate-200/80 transition-all duration-300 flex flex-col">
      <div className="relative h-64 overflow-hidden bg-navy-900">
        <img
          src={getMediaUrl(image, fallbackImage)}
          alt={title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-transparent to-transparent" />
        <div className="absolute bottom-4 left-5 right-5">
          <p className="text-xs uppercase tracking-[0.2em] text-gold-300 font-medium">
            {tagline}
          </p>
          <h3 className="font-serif text-2xl text-white font-semibold mt-1">{title}</h3>
        </div>
      </div>
      <div className="p-6 flex-1 flex flex-col justify-between">
        <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
        <Link
          to={to}
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-900 hover:text-gold-600 transition"
        >
          Explore {title}
          <ArrowUpRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
