import { useEffect, useState } from "react";
import { CheckCircle2, Plus, Save, Trash2 } from "lucide-react";
import LoadingSpinner from "../components/common/LoadingSpinner";
import { useSiteConfig } from "../context/SiteConfigContext";
import { extractApiError, getMediaUrl } from "../services/api";
import { paymentService } from "../services/paymentService";

export default function ContentManagement() {
  const { reloadConfig } = useSiteConfig();
  const [content, setContent] = useState(null);
  const [bizList, setBizList] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [heroFile, setHeroFile] = useState(null);
  const [aboutFile, setAboutFile] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [newTestimonial, setNewTestimonial] = useState({
    customer_name: "",
    designation_or_event: "",
    rating: 5,
    quote: "",
  });

  const loadAll = () => {
    Promise.all([
      paymentService.getAdminWebsiteContent(),
      paymentService.getAdminTestimonials(),
      paymentService.getAdminBusinesses(),
    ]).then(([c, t, b]) => {
      setContent(c);
      setTestimonials(t.results || t);
      setBizList(b.results || b);
    });
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSaveContent = async (e) => {
    e.preventDefault();
    setError("");
    setSaved(false);
    const fd = new FormData();
    const fields = [
      "brand_name",
      "brand_tagline",
      "currency_symbol",
      "currency_code",
      "hero_heading",
      "hero_subheading",
      "hero_cta_text",
      "about_heading",
      "about_intro",
      "about_history",
      "about_vision",
      "about_mission",
      "primary_phone",
      "primary_email",
      "primary_address",
      "footer_text",
    ];
    fields.forEach((f) => fd.append(f, content[f] || ""));
    if (heroFile) fd.append("hero_image", heroFile);
    if (aboutFile) fd.append("about_image", aboutFile);
    if (logoFile) fd.append("logo", logoFile);

    try {
      await paymentService.updateAdminWebsiteContent(fd);
      await reloadConfig();
      setSaved(true);
    } catch (err) {
      setError(extractApiError(err, "Failed to update website content."));
    }
  };

  const handleAddTestimonial = async (e) => {
    e.preventDefault();
    await paymentService.createTestimonial(newTestimonial);
    setNewTestimonial({
      customer_name: "",
      designation_or_event: "",
      rating: 5,
      quote: "",
    });
    loadAll();
  };

  if (!content) return <LoadingSpinner label="Loading CMS settings..." />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-bold text-navy-900">
          Website Content Management
        </h1>
        <p className="text-sm text-slate-500">
          Update brand name, hero imagery, about copy, contact details, and testimonials without editing code.
        </p>
      </div>

      {saved && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> Website content updated successfully!
        </div>
      )}
      {error && <div className="p-3.5 rounded-xl bg-rose-50 text-rose-700 text-sm">{error}</div>}

      <form
        onSubmit={handleSaveContent}
        className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-5"
      >
        <h2 className="font-serif text-xl font-semibold text-navy-900">
          Brand &amp; Public Pages Configuration
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Business Brand Name
            </label>
            <input
              value={content.brand_name || ""}
              onChange={(e) => setContent({ ...content, brand_name: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Currency Symbol
            </label>
            <input
              value={content.currency_symbol || "₹"}
              onChange={(e) =>
                setContent({ ...content, currency_symbol: e.target.value })
              }
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Hero CTA Text
            </label>
            <input
              value={content.hero_cta_text || ""}
              onChange={(e) =>
                setContent({ ...content, hero_cta_text: e.target.value })
              }
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Upload Brand Logo
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setLogoFile(e.target.files[0])}
              className="text-xs mt-1"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Homepage Hero Heading
            </label>
            <input
              value={content.hero_heading || ""}
              onChange={(e) =>
                setContent({ ...content, hero_heading: e.target.value })
              }
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Replace Hero Image
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setHeroFile(e.target.files[0])}
              className="text-xs mt-1"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
            Hero Subheading
          </label>
          <textarea
            rows="2"
            value={content.hero_subheading || ""}
            onChange={(e) =>
              setContent({ ...content, hero_subheading: e.target.value })
            }
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              About Heading
            </label>
            <input
              value={content.about_heading || ""}
              onChange={(e) =>
                setContent({ ...content, about_heading: e.target.value })
              }
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
              Replace About Image
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setAboutFile(e.target.files[0])}
              className="text-xs mt-1"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <textarea
            rows="2"
            placeholder="About Intro"
            value={content.about_intro || ""}
            onChange={(e) => setContent({ ...content, about_intro: e.target.value })}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <textarea
            rows="2"
            placeholder="Business History"
            value={content.about_history || ""}
            onChange={(e) => setContent({ ...content, about_history: e.target.value })}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <textarea
            rows="2"
            placeholder="Vision"
            value={content.about_vision || ""}
            onChange={(e) => setContent({ ...content, about_vision: e.target.value })}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <textarea
            rows="2"
            placeholder="Mission"
            value={content.about_mission || ""}
            onChange={(e) => setContent({ ...content, about_mission: e.target.value })}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            placeholder="Primary Phone"
            value={content.primary_phone || ""}
            onChange={(e) =>
              setContent({ ...content, primary_phone: e.target.value })
            }
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            placeholder="Primary Email"
            value={content.primary_email || ""}
            onChange={(e) =>
              setContent({ ...content, primary_email: e.target.value })
            }
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            placeholder="Primary Address"
            value={content.primary_address || ""}
            onChange={(e) =>
              setContent({ ...content, primary_address: e.target.value })
            }
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-navy-900 text-gold-300 text-sm font-semibold"
        >
          <Save className="w-4 h-4" /> Save Website Content
        </button>
      </form>

      {/* Business Category Card Cover Images */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
        <h2 className="font-serif text-xl font-semibold text-navy-900">
          Business Card Cover Images (Convention Hall, Resort, Rooms)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {bizList.map((b) => (
            <div key={b.id} className="border border-slate-200 rounded-xl p-4 space-y-3">
              {b.hero_image && (
                <img
                  src={getMediaUrl(b.hero_image)}
                  alt={b.name}
                  className="w-full h-32 object-cover rounded-lg"
                />
              )}
              <p className="font-serif font-semibold text-navy-900">{b.name}</p>
              <input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files[0];
                  if (!file) return;
                  const fd = new FormData();
                  fd.append("hero_image", file);
                  await paymentService.updateBusiness(b.id, fd);
                  await reloadConfig();
                  loadAll();
                  setSaved(true);
                }}
                className="text-xs w-full"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Testimonials Management */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4">
        <h2 className="font-serif text-xl font-semibold text-navy-900">
          Manage Testimonials
        </h2>
        <form onSubmit={handleAddTestimonial} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            required
            placeholder="Customer Name *"
            value={newTestimonial.customer_name}
            onChange={(e) =>
              setNewTestimonial({ ...newTestimonial, customer_name: e.target.value })
            }
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            placeholder="Event / Stay"
            value={newTestimonial.designation_or_event}
            onChange={(e) =>
              setNewTestimonial({
                ...newTestimonial,
                designation_or_event: e.target.value,
              })
            }
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Quote *"
            value={newTestimonial.quote}
            onChange={(e) =>
              setNewTestimonial({ ...newTestimonial, quote: e.target.value })
            }
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-xl bg-navy-900 text-gold-300 text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> Add Testimonial
          </button>
        </form>

        <div className="space-y-2">
          {testimonials.map((t) => (
            <div
              key={t.id}
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-sm"
            >
              <div>
                <p className="font-semibold text-navy-900">
                  {t.customer_name} ({t.designation_or_event})
                </p>
                <p className="text-xs text-slate-600 italic">&ldquo;{t.quote}&rdquo;</p>
              </div>
              <button
                onClick={async () => {
                  await paymentService.deleteTestimonial(t.id);
                  loadAll();
                }}
                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
