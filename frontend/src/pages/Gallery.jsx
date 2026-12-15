import { useEffect, useState } from "react";
import { X } from "lucide-react";
import LoadingSpinner from "../components/common/LoadingSpinner";
import { getMediaUrl } from "../services/api";
import { publicService } from "../services/publicService";

const FILTERS = [
  { slug: "", label: "All Galleries" },
  { slug: "convention-hall", label: "Convention Hall" },
  { slug: "resort", label: "Resort" },
  { slug: "rooms", label: "Rooms / Accommodation" },
];

export default function Gallery() {
  const [images, setImages] = useState([]);
  const [activeFilter, setActiveFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState(null);

  useEffect(() => {
    setLoading(true);
    publicService
      .getGallery(activeFilter ? { business_category__slug: activeFilter } : {})
      .then(setImages)
      .finally(() => setLoading(false));
  }, [activeFilter]);

  return (
    <div>
      <section className="bg-gradient-to-b from-slate-50 to-white border-b border-slate-200/80 text-navy-900 py-14 px-4 sm:px-6 lg:px-8 text-center">
        <p className="text-xs uppercase tracking-[0.25em] text-gold-600 font-semibold">
          Visual Showcase
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-navy-900 mt-2">
          Property &amp; Business Gallery
        </h1>
        <p className="mt-3 text-slate-600 text-sm sm:text-base max-w-xl mx-auto">
          Browse curated photography across our Convention Halls, Resort spaces, and Rooms.
        </p>
      </section>

      <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="flex flex-wrap justify-center gap-2 mb-10">
          {FILTERS.map((f) => (
            <button
              key={f.slug}
              onClick={() => setActiveFilter(f.slug)}
              className={`px-5 py-2 rounded-full text-sm font-medium border transition ${
                activeFilter === f.slug
                  ? "bg-navy-900 text-gold-300 border-navy-900"
                  : "bg-white text-navy-800 border-slate-300 hover:border-gold-400"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingSpinner label="Loading gallery..." />
        ) : images.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 text-slate-500">
            No gallery photographs uploaded for this category yet. Administrators can upload images from Gallery Management.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {images.map((img) => (
              <button
                key={img.id}
                onClick={() => setLightbox(img)}
                className="group relative rounded-2xl overflow-hidden h-72 bg-navy-900 shadow-md text-left"
              >
                <img
                  src={getMediaUrl(img.image)}
                  alt={img.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <span className="text-[11px] uppercase tracking-widest text-gold-300">
                    {img.business_name} {img.property_name ? `• ${img.property_name}` : ""}
                  </span>
                  <h3 className="font-serif text-lg font-semibold">{img.title}</h3>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-navy-950/90 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-navy-900 rounded-2xl overflow-hidden border border-gold-400/30"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setLightbox(null)}
              className="absolute top-3 right-3 p-2 rounded-full bg-navy-950/80 text-white hover:text-gold-400"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={getMediaUrl(lightbox.image)}
              alt={lightbox.title}
              className="w-full max-h-[75vh] object-contain bg-black"
            />
            <div className="p-5 text-white">
              <p className="text-xs uppercase tracking-widest text-gold-300">
                {lightbox.business_name}
              </p>
              <h4 className="font-serif text-xl font-semibold mt-0.5">{lightbox.title}</h4>
              {lightbox.caption && (
                <p className="text-sm text-slate-300 mt-1">{lightbox.caption}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
