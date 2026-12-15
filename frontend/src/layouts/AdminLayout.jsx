import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  BarChart3,
  BedDouble,
  Building,
  Building2,
  CalendarDays,
  ClipboardList,
  CreditCard,
  ExternalLink,
  FileText,
  Image,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Settings,
  Sparkles,
  Trees,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSiteConfig } from "../context/SiteConfigContext";
import { getMediaUrl } from "../services/api";
import defaultLogo from "../assets/mana-logo.jpg";

const NAV_GROUPS = [
  {
    title: "Operations",
    items: [
      { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
      { to: "/admin/calendar", label: "Calendar", icon: CalendarDays },
      { to: "/admin/inquiries", label: "Inquiries", icon: ClipboardList },
      { to: "/admin/bookings", label: "Bookings", icon: FileText },
      { to: "/admin/payments", label: "Payments", icon: CreditCard },
      { to: "/admin/customers", label: "Customers", icon: Users },
    ],
  },
  {
    title: "Businesses",
    items: [
      { to: "/admin/convention-hall", label: "Convention Hall", icon: Building2 },
      { to: "/admin/resort", label: "Resort", icon: Trees },
      { to: "/admin/rooms", label: "Rooms", icon: BedDouble },
      { to: "/admin/properties", label: "Properties", icon: MapPin },
    ],
  },
  {
    title: "Website & Admin",
    items: [
      { to: "/admin/gallery", label: "Gallery", icon: Image },
      { to: "/admin/amenities", label: "Amenities", icon: Sparkles },
      { to: "/admin/content", label: "Website Content", icon: Building },
      { to: "/admin/reports", label: "Reports", icon: BarChart3 },
      { to: "/admin/staff", label: "Staff", icon: UserCog, superAdminOnly: true },
      { to: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const { siteConfig } = useSiteConfig();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/admin/login");
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-navy-900 text-ivory-100">
      <div className="px-5 py-4 border-b border-navy-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={getMediaUrl(siteConfig?.logo, defaultLogo)}
            alt={siteConfig?.brand_name || "MANA"}
            className="h-9 w-12 rounded-lg object-contain bg-black px-1 border border-gold-400/40 shrink-0"
          />
          <div className="min-w-0">
            <p className="font-serif text-lg font-bold text-gold-300 truncate max-w-[140px]">
              {siteConfig?.brand_name || "MANA"}
            </p>
            <p className="text-[11px] uppercase tracking-widest text-slate-400">
              Admin Panel
            </p>
          </div>
        </div>
        <button
          className="lg:hidden text-slate-300"
          onClick={() => setSidebarOpen(false)}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => {
          const items = group.items.filter(
            (item) =>
              !item.superAdminOnly || user?.is_super_admin || user?.role === "SUPER_ADMIN"
          );
          return (
            <div key={group.title}>
              <p className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition ${
                          isActive
                            ? "bg-gold-400 text-navy-950 font-semibold shadow-sm"
                            : "text-slate-300 hover:bg-navy-800 hover:text-white"
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-navy-800 space-y-2">
        <Link
          to="/"
          target="_blank"
          className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-xl border border-navy-700 text-xs text-slate-300 hover:text-gold-300 hover:border-gold-400/40 transition"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Public Website
        </Link>
        <button
          onClick={handleLogout}
          className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-xl bg-rose-950/50 text-rose-200 hover:bg-rose-900/70 text-xs font-medium transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          Logout ({user?.username})
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-100">
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-60 h-full shadow-2xl">{SidebarContent}</div>
          <div
            className="flex-1 bg-black/60"
            onClick={() => setSidebarOpen(false)}
          />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-navy-900 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm text-slate-600">
              <strong className="text-navy-900">{siteConfig?.brand_name || "MANA"}</strong>
              <span className="hidden sm:inline"> • {user?.full_name || user?.username}</span>
            </span>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-navy-900 text-gold-300">
            {user?.role?.replace("_", " ")}
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
