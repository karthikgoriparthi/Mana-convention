import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, Menu, Shield, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useSiteConfig } from "../../context/SiteConfigContext";
import { getMediaUrl } from "../../services/api";
import defaultLogo from "../../assets/mana-logo.jpg";

const VENUE_LINKS = [
  { to: "/convention-hall", label: "Convention Hall" },
  { to: "/resort", label: "Resort" },
  { to: "/rooms", label: "Rooms & Suites" },
];

const PRIMARY_LINKS = [
  { to: "/", label: "Home" },
  { to: "/properties", label: "Properties" },
  { to: "/gallery", label: "Gallery" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

const MOBILE_LINKS = [
  { to: "/", label: "Home" },
  { to: "/convention-hall", label: "Convention Hall" },
  { to: "/resort", label: "Resort" },
  { to: "/rooms", label: "Rooms & Suites" },
  { to: "/properties", label: "Properties" },
  { to: "/gallery", label: "Gallery" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

export default function Navbar() {
  const { siteConfig } = useSiteConfig();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [venuesOpen, setVenuesOpen] = useState(false);
  const dropdownRef = useRef(null);

  const isVenueActive = VENUE_LINKS.some((v) => location.pathname.startsWith(v.to));

  useEffect(() => {
    setVenuesOpen(false);
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setVenuesOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleStaffPortalClick = (e) => {
    e.preventDefault();
    setOpen(false);
    setVenuesOpen(false);
    logout();
    navigate("/admin/login");
  };

  const navLinkClass = ({ isActive }) =>
    `px-3.5 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
      isActive
        ? "bg-gold-400/15 text-navy-900 font-semibold"
        : "text-slate-600 hover:text-navy-900 hover:bg-slate-100"
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 text-navy-900 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-3 shrink-0 group">
          <img
            src={getMediaUrl(siteConfig?.logo, defaultLogo)}
            alt={siteConfig?.brand_name || "MANA"}
            className="h-10 w-14 rounded-lg object-contain bg-black px-1 border border-gold-400/50 shadow-sm"
          />
          <div className="leading-tight">
            <span className="font-serif text-lg font-bold tracking-wider text-navy-900 group-hover:text-gold-600 transition block">
              {siteConfig?.brand_name || "MANA"}
            </span>
            <p className="text-[10px] uppercase tracking-[0.08em] text-slate-500 hidden sm:block whitespace-nowrap">
              Where Togetherness Becomes a Tradition
            </p>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setVenuesOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                isVenueActive
                  ? "bg-gold-400/15 text-navy-900 font-semibold"
                  : "text-slate-600 hover:text-navy-900 hover:bg-slate-100"
              }`}
            >
              Venues
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${venuesOpen ? "rotate-180" : ""}`}
              />
            </button>

            {venuesOpen && (
              <div className="absolute left-0 mt-2 w-48 rounded-xl bg-white border border-slate-200 shadow-xl py-1.5 z-50">
                {VENUE_LINKS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setVenuesOpen(false)}
                    className={({ isActive }) =>
                      `block px-4 py-2 text-sm transition ${
                        isActive
                          ? "bg-gold-400/15 text-navy-900 font-semibold"
                          : "text-slate-700 hover:bg-slate-50 hover:text-navy-900"
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
            )}
          </div>

          {PRIMARY_LINKS.slice(1).map((item) => (
            <NavLink key={item.to} to={item.to} className={navLinkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <Link
            to="/admin/login"
            onClick={handleStaffPortalClick}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-900 px-3 py-2 rounded-full border border-slate-200 hover:border-gold-400 whitespace-nowrap transition"
          >
            <Shield className="w-3.5 h-3.5 text-gold-600" />
            Staff Portal
          </Link>
          <Link
            to="/properties"
            className="px-5 py-2 rounded-full bg-navy-900 text-gold-300 font-semibold text-sm whitespace-nowrap shadow-sm hover:bg-navy-800 transition"
          >
            Book Now
          </Link>
        </div>

        <button
          className="lg:hidden p-2 rounded-lg text-navy-900 hover:bg-slate-100"
          onClick={() => setOpen((p) => !p)}
          aria-label="Toggle menu"
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-1.5">
          {MOBILE_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `block px-3.5 py-2 rounded-xl text-sm font-medium ${
                  isActive
                    ? "bg-gold-400/15 text-navy-900 font-semibold"
                    : "text-slate-700 hover:bg-slate-100"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="pt-3 mt-2 flex flex-col gap-2 border-t border-slate-200">
            <Link
              to="/properties"
              onClick={() => setOpen(false)}
              className="w-full text-center px-5 py-2.5 rounded-full bg-navy-900 text-gold-300 font-semibold text-sm"
            >
              Book Now
            </Link>
            <Link
              to="/admin/login"
              onClick={handleStaffPortalClick}
              className="w-full text-center px-4 py-2 rounded-xl border border-slate-200 text-xs text-slate-600"
            >
              Staff / Admin Dashboard
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
