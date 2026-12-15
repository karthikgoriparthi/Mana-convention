export default function LoadingSpinner({ label = "Loading...", light = false }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10">
      <div
        className={`w-9 h-9 rounded-full border-2 border-t-transparent animate-spin ${
          light ? "border-gold-400" : "border-navy-900"
        }`}
      />
      <p className={`text-sm ${light ? "text-ivory-200" : "text-slate-600"}`}>{label}</p>
    </div>
  );
}
