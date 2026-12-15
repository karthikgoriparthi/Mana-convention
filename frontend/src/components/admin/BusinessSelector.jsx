import { BedDouble, Building2, Layers, Trees } from "lucide-react";

const OPTIONS = [
  { slug: "", label: "All Businesses", icon: Layers },
  { slug: "convention-hall", label: "Convention Hall", icon: Building2 },
  { slug: "resort", label: "Resort", icon: Trees },
  { slug: "rooms", label: "Rooms", icon: BedDouble },
];

export default function BusinessSelector({
  value,
  onChange,
  includeAll = true,
}) {
  const items = includeAll ? OPTIONS : OPTIONS.filter((o) => o.slug !== "");

  return (
    <div className="flex flex-wrap gap-2">
      {items.map((opt) => {
        const Icon = opt.icon;
        const active = value === opt.slug;
        return (
          <button
            key={opt.slug || "all"}
            type="button"
            onClick={() => onChange(opt.slug)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition ${
              active
                ? "bg-navy-900 text-gold-300 border-navy-900 shadow-sm"
                : "bg-white text-navy-800 border-slate-200 hover:border-gold-400 hover:bg-ivory-50"
            }`}
          >
            <Icon className="w-4 h-4" />
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
