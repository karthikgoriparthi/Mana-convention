import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import Modal from "../components/common/Modal";
import { useSiteConfig } from "../context/SiteConfigContext";
import { extractApiError } from "../services/api";
import { authService } from "../services/authService";

export default function StaffManagement() {
  const { businesses, properties } = useSiteConfig();
  const [staff, setStaff] = useState([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    username: "",
    email: "",
    first_name: "",
    last_name: "",
    phone: "",
    role: "STAFF",
    password: "",
    assigned_businesses: [],
    assigned_properties: [],
    can_record_payments: false,
    can_manage_inquiries: true,
    can_manage_content: false,
  });

  const loadStaff = () => {
    authService.getStaff().then((r) => setStaff(r.results || r));
  };

  useEffect(() => {
    loadStaff();
  }, []);

  const toggleArr = (key, id) => {
    setForm((p) => ({
      ...p,
      [key]: p[key].includes(id) ? p[key].filter((x) => x !== id) : [...p[key], id],
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await authService.createStaff(form);
      setOpen(false);
      loadStaff();
    } catch (err) {
      setError(extractApiError(err, "Could not create staff user."));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-navy-900">
            Staff &amp; User Management
          </h1>
          <p className="text-sm text-slate-500">
            Manage Super Admins, Business Admins, and Staff permissions.
          </p>
        </div>
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy-900 text-gold-300 text-sm font-semibold"
        >
          <Plus className="w-4 h-4" /> Add Staff / Admin
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Permissions</th>
                <th className="px-5 py-3">Assigned Businesses</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {staff.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-navy-900">
                      {u.full_name} (@{u.username})
                    </p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-navy-900 text-gold-300">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    {u.can_record_payments ? "Payments • " : ""}
                    {u.can_manage_inquiries ? "Inquiries • " : ""}
                    {u.can_manage_content ? "CMS" : ""}
                  </td>
                  <td className="px-5 py-3.5 text-xs">
                    {u.assigned_businesses?.length
                      ? businesses
                          .filter((b) => u.assigned_businesses.includes(b.id))
                          .map((b) => b.name)
                          .join(", ")
                      : u.role === "SUPER_ADMIN"
                      ? "All Businesses"
                      : "None"}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {u.username !== "superadmin" && (
                      <button
                        onClick={async () => {
                          if (!window.confirm(`Delete user ${u.username}?`)) return;
                          await authService.deleteStaff(u.id);
                          loadStaff();
                        }}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Create Staff / Admin User">
        <form onSubmit={handleCreate} className="space-y-4">
          {error && <div className="p-3 bg-rose-50 text-rose-700 text-sm rounded-xl">{error}</div>}
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              placeholder="Username *"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              required
              type="password"
              placeholder="Password (min 8 chars) *"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              placeholder="First Name"
              value={form.first_name}
              onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              placeholder="Last Name"
              value={form.last_name}
              onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="STAFF">Staff</option>
              <option value="ADMIN">Admin</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase text-slate-600 mb-1">
              Assign Businesses:
            </p>
            <div className="flex flex-wrap gap-3 text-sm">
              {businesses.map((b) => (
                <label key={b.id} className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={form.assigned_businesses.includes(b.id)}
                    onChange={() => toggleArr("assigned_businesses", b.id)}
                  />
                  {b.name}
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase text-slate-600 mb-1">
              Assign Properties (optional):
            </p>
            <div className="flex flex-wrap gap-3 text-sm">
              {properties.map((p) => (
                <label key={p.id} className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={form.assigned_properties.includes(p.id)}
                    onChange={() => toggleArr("assigned_properties", p.id)}
                  />
                  {p.name}
                </label>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-sm">
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={form.can_record_payments}
                onChange={(e) =>
                  setForm({ ...form, can_record_payments: e.target.checked })
                }
              />
              Can Record Payments
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={form.can_manage_inquiries}
                onChange={(e) =>
                  setForm({ ...form, can_manage_inquiries: e.target.checked })
                }
              />
              Can Manage Inquiries
            </label>
            <label className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={form.can_manage_content}
                onChange={(e) =>
                  setForm({ ...form, can_manage_content: e.target.checked })
                }
              />
              Can Manage Content
            </label>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-full bg-navy-900 text-gold-300 text-sm font-semibold"
          >
            Create User
          </button>
        </form>
      </Modal>
    </div>
  );
}
