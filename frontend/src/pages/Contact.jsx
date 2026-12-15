import { useState } from "react";
import { CheckCircle2, ExternalLink, Mail, MapPin, Phone, Send } from "lucide-react";
import { useSiteConfig } from "../context/SiteConfigContext";
import { extractApiError } from "../services/api";
import { publicService } from "../services/publicService";

export default function Contact() {
  const { siteConfig, properties } = useSiteConfig();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    property: "",
    subject: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await publicService.submitContact({
        ...form,
        property: form.property ? Number(form.property) : null,
      });
      setSent(true);
      setForm({ name: "", email: "", phone: "", property: "", subject: "", message: "" });
    } catch (err) {
      setError(extractApiError(err, "Unable to send your message."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <section className="bg-gradient-to-b from-slate-50 to-white border-b border-slate-200/80 text-navy-900 py-14 px-4 sm:px-6 lg:px-8 text-center">
        <p className="text-xs uppercase tracking-[0.25em] text-gold-600 font-semibold">
          Get In Touch
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-navy-900 mt-2">
          Contact &amp; Property Locations
        </h1>
        <p className="mt-3 text-slate-600 text-sm sm:text-base max-w-2xl mx-auto">
          Reach our central concierge or connect directly with any of our properties.
        </p>
      </section>

      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <h2 className="font-serif text-2xl font-bold text-navy-900">
              Central Hospitality Desk
            </h2>
            <div className="mt-4 space-y-3 text-sm text-slate-700">
              <p className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-gold-500" />
                {siteConfig?.primary_phone}
              </p>
              <p className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-gold-500" />
                {siteConfig?.primary_email}
              </p>
              <p className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-gold-500 shrink-0 mt-0.5" />
                {siteConfig?.primary_address}
              </p>
            </div>
          </div>

          {properties.map((prop) => (
            <div
              key={prop.id}
              className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-3"
            >
              <h3 className="font-serif text-xl font-bold text-navy-900">{prop.name}</h3>
              <p className="text-sm text-slate-600">
                {prop.address}, {prop.city}, {prop.state} {prop.postal_code}
              </p>
              <p className="text-xs text-slate-500">
                {prop.phone} • {prop.email}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {prop.property_businesses?.map((pb) => (
                  <span
                    key={pb.id}
                    className="px-2.5 py-0.5 rounded-full text-[11px] bg-navy-900 text-gold-300"
                  >
                    {pb.business_name}
                  </span>
                ))}
              </div>
              {prop.google_maps_embed_url && (
                <iframe
                  title={`${prop.name} Map`}
                  src={prop.google_maps_embed_url}
                  className="w-full h-44 rounded-xl border border-slate-200 mt-2"
                  loading="lazy"
                />
              )}
              {prop.google_maps_link && (
                <a
                  href={prop.google_maps_link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-600 hover:text-gold-500"
                >
                  Open in Google Maps <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          ))}
        </div>

        <div className="lg:col-span-7">
          <div className="bg-white rounded-2xl p-8 shadow-lg border border-slate-200">
            <h2 className="font-serif text-2xl font-bold text-navy-900">
              Send a General Inquiry
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Have questions about packages, corporate tie-ups, or multi-day events? Write to us.
            </p>

            {sent && (
              <div className="mt-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                Thank you! Your message has been received by our team.
              </div>
            )}
            {error && (
              <div className="mt-5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                    Full Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                    Phone
                  </label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                    Property (Optional)
                  </label>
                  <select
                    value={form.property}
                    onChange={(e) => setForm({ ...form, property: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold-400"
                  >
                    <option value="">General / All Properties</option>
                    {properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  Subject
                </label>
                <input
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                  Message *
                </label>
                <textarea
                  rows="4"
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold-400"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-navy-900 text-gold-300 font-semibold text-sm hover:bg-navy-800 transition"
              >
                <Send className="w-4 h-4" />
                {submitting ? "Sending..." : "Send Message"}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
