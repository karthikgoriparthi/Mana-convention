import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useSiteConfig } from "../context/SiteConfigContext";
import { extractApiError, getMediaUrl } from "../services/api";
import { paymentService } from "../services/paymentService";

export default function GalleryManagement() {
  const { businesses, properties } = useSiteConfig();
  const [images, setImages] = useState([]);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [businessId, setBusinessId] = useState("");
  const [propertyId, setPropertyId] = useState("");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");

  const loadGallery = () => {
    paymentService.getAdminGallery().then((r) => setImages(r.results || r));
  };

  useEffect(() => {
    loadGallery();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    setError("");
    if (!file) {
      setError("Please select an image file.");
      return;
    }
    const fd = new FormData();
    fd.append("business_category", businessId || businesses[0]?.id);
    if (propertyId) fd.append("property", propertyId);
    fd.append("title", title);
    fd.append("caption", caption);
    fd.append("image", file);
    try {
      await paymentService.uploadGalleryImage(fd);
      setTitle("");
      setCaption("");
      setFile(null);
      loadGallery();
    } catch (err) {
      setError(extractApiError(err, "Upload failed."));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-bold text-navy-900">
          Gallery Management
        </h1>
        <p className="text-sm text-slate-500">
          Upload and organize photographs for Convention Hall, Resort, and Rooms.
        </p>
      </div>

      <form
        onSubmit={handleUpload}
        className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4"
      >
        <h2 className="font-serif text-lg font-semibold text-navy-900">
          Upload New Photograph
        </h2>
        {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-sm">{error}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={businessId || businesses[0]?.id || ""}
            onChange={(e) => setBusinessId(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          >
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <select
            value={propertyId}
            onChange={(e) => setPropertyId(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Any Property</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Image Title *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            placeholder="Caption (optional)"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setFile(e.target.files[0])}
            className="text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy-900 text-gold-300 text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> Upload Photo
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {images.map((img) => (
          <div
            key={img.id}
            className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-200"
          >
            <img
              src={getMediaUrl(img.image)}
              alt={img.title}
              className="w-full h-52 object-cover"
            />
            <div className="p-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase font-semibold text-gold-600">
                  {img.business_name}
                </p>
                <p className="font-semibold text-navy-900 text-sm">{img.title}</p>
              </div>
              <button
                onClick={async () => {
                  await paymentService.deleteGalleryImage(img.id);
                  loadGallery();
                }}
                className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
