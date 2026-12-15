import { useState } from "react";
import { CheckCircle2, KeyRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { extractApiError } from "../services/api";
import { authService } from "../services/authService";

export default function Settings() {
  const { user } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(false);
    try {
      await authService.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      setError(extractApiError(err, "Could not update password."));
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="font-serif text-3xl font-bold text-navy-900">
          Account &amp; System Settings
        </h1>
        <p className="text-sm text-slate-500">
          Manage your profile credentials and view role access scope.
        </p>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-2 text-sm">
        <h2 className="font-serif text-xl font-semibold text-navy-900">Your Profile</h2>
        <p>
          <strong>Name:</strong> {user?.full_name} (@{user?.username})
        </p>
        <p>
          <strong>Email:</strong> {user?.email || "—"}
        </p>
        <p>
          <strong>Role:</strong> {user?.role}
        </p>
        <p>
          <strong>Assigned Businesses:</strong>{" "}
          {user?.assigned_business_slugs?.join(", ") || "None"}
        </p>
      </div>

      <form
        onSubmit={handlePasswordChange}
        className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 space-y-4"
      >
        <h2 className="font-serif text-xl font-semibold text-navy-900 flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-gold-500" /> Change Password
        </h2>
        {success && (
          <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> Password updated successfully.
          </div>
        )}
        {error && <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-sm">{error}</div>}
        <input
          type="password"
          required
          placeholder="Current Password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
        />
        <input
          type="password"
          required
          minLength={8}
          placeholder="New Password (min 8 characters)"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
        />
        <button
          type="submit"
          className="px-6 py-2.5 rounded-full bg-navy-900 text-gold-300 text-sm font-semibold"
        >
          Update Password
        </button>
      </form>
    </div>
  );
}
