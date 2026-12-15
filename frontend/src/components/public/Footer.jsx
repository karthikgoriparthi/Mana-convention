import { Link } from "react-router-dom";
import { Mail, MapPin, Phone } from "lucide-react";
import { useSiteConfig } from "../../context/SiteConfigContext";

export default function Footer() {
  const { siteConfig, properties } = useSiteConfig();

  return (
    <footer className="bg-slate-50 text-slate-700 border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        <div>
          <h3 className="font-serif text-2xl text-navy-900 font-semibold">
            {siteConfig?.brand_name || "MANA"}
          </h3>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            {siteConfig?.footer_text ||
              "Curated Convention Halls, Luxury Resort Escapes & Signature Rooms."}
          </p>
        </div>

        <div>
          <h4 className="font-serif text-lg text-navy-900 font-semibold mb-4">Our Businesses</h4>
          <ul className="space-y-2.5 text-sm text-slate-600">
            <li>
              <Link to="/convention-hall" className="hover:text-gold-600 transition">
                Convention Hall &amp; Events
              </Link>
            </li>
            <li>
              <Link to="/resort" className="hover:text-gold-600 transition">
                Luxury Resort &amp; Retreats
              </Link>
            </li>
            <li>
              <Link to="/rooms" className="hover:text-gold-600 transition">
                Rooms &amp; Accommodations
              </Link>
            </li>
            <li>
              <Link to="/gallery" className="hover:text-gold-600 transition">
                Photo Gallery
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-serif text-lg text-navy-900 font-semibold mb-4">Our Properties</h4>
          <ul className="space-y-3 text-sm text-slate-600">
            {properties?.length > 0 ? (
              properties.slice(0, 3).map((p) => (
                <li key={p.id}>
                  <Link
                    to={`/properties/${p.slug}`}
                    className="flex items-start gap-2 hover:text-navy-900 transition"
                  >
                    <MapPin className="w-4 h-4 text-gold-600 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-navy-900 block">{p.name}</strong>
                      {p.address}, {p.city}
                    </span>
                  </Link>
                </li>
              ))
            ) : (
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-gold-600 shrink-0 mt-0.5" />
                <span>{siteConfig?.primary_address}</span>
              </li>
            )}
          </ul>
        </div>

        <div>
          <h4 className="font-serif text-lg text-navy-900 font-semibold mb-4">Concierge Contact</h4>
          <ul className="space-y-3 text-sm text-slate-600">
            <li className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-gold-600 shrink-0" />
              <span>{siteConfig?.primary_phone}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-gold-600 shrink-0" />
              <span>{siteConfig?.primary_email}</span>
            </li>
            <li className="pt-2">
              <Link
                to="/contact"
                className="inline-block px-5 py-2 rounded-full border border-navy-900/20 bg-white text-navy-900 hover:border-gold-500 hover:text-gold-600 text-xs font-semibold transition shadow-sm"
              >
                Send General Inquiry
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-200 bg-white py-5 px-4 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()}{" "}
        {siteConfig?.brand_name || "MANA"}. All rights reserved.
      </div>
    </footer>
  );
}
