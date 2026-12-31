import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/auth/useAuth";
import { requireClient } from "@/services/supabase/SupabaseService";
import { updateProfile } from "@/services/profiles/ProfileService";
import AccountShell from "@/components/accounts/AccountShell";
import Button from "@/components/ui/Button";
import Field, { inputClasses } from "@/components/ui/Field";

const detailsOf = (profile) => ({
  full_name: profile?.full_name ?? "",
  phone: profile?.phone ?? "",
});

export default function AccountView() {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState("");

  const [fields, setFields] = useState(() => detailsOf(profile));
  // What the form last loaded or saved, to tell an edited field by.
  const loaded = useRef(fields);

  // A newer profile fills the fields nobody has edited here.
  useEffect(() => {
    if (!profile) return;
    const before = loaded.current;
    const next = detailsOf(profile);
    loaded.current = next;
    setFields((current) => ({
      full_name:
        current.full_name === before.full_name
          ? next.full_name
          : current.full_name,
      phone: current.phone === before.phone ? next.phone : current.phone,
    }));
  }, [profile]);

  function edit(event) {
    const { name, value } = event.target;
    setFields((current) => ({ ...current, [name]: value }));
  }

  async function onSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setStatus("");
    setError("");
    try {
      // Only edited fields are sent, so this window can't put back an old phone
      // number while saving a name.
      const changes = {};
      const name = fields.full_name.trim();
      const phone = fields.phone.trim();
      if (name !== loaded.current.full_name) changes.full_name = name;
      if (phone !== loaded.current.phone) changes.phone = phone || null;
      if (Object.keys(changes).length > 0) {
        await updateProfile(user.id, changes);
        loaded.current = { full_name: name, phone };
        setFields((current) => ({
          full_name:
            current.full_name === fields.full_name ? name : current.full_name,
          phone: current.phone === fields.phone ? phone : current.phone,
        }));
        await refreshProfile();
      }
      setStatus("Saved");
    } catch (caught) {
      setError(caught.message);
    } finally {
      setBusy(false);
    }
  }

  async function onPasswordSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const password = new FormData(form).get("password");
    setPasswordStatus("");
    try {
      const supabase = await requireClient();
      const { error: caught } = await supabase.auth.updateUser({ password });
      if (caught) throw caught;
      form.reset();
      setPasswordStatus("Password updated");
    } catch (caught) {
      setPasswordStatus(caught.message);
    }
  }

  async function onSignOut() {
    await signOut();
    navigate("/", { replace: true });
  }

  return (
    <AccountShell title="Profile">
      <div className="grid max-w-3xl gap-10 lg:grid-cols-2">
        <form onSubmit={onSubmit} className="space-y-4">
          <h2 className="font-display text-xl font-semibold">Your Details</h2>
          <Field
            label="Full Name"
            hint="This shows next to questions you post."
          >
            <input
              name="full_name"
              value={fields.full_name}
              onChange={edit}
              autoComplete="name"
              className={inputClasses}
            />
          </Field>
          <Field label="Phone">
            <input
              name="phone"
              type="tel"
              autoComplete="tel"
              value={fields.phone}
              onChange={edit}
              className={inputClasses}
            />
          </Field>
          <Field label="Email" hint="Contact the office to change your email.">
            <input
              value={user.email}
              readOnly
              className={`${inputClasses} bg-surface-sunken`}
            />
          </Field>
          {error ? (
            <p className="text-sm font-medium text-brand-red">{error}</p>
          ) : null}
          {status ? (
            <p className="text-sm font-semibold text-brand-blue">{status}</p>
          ) : null}
          <Button type="submit" disabled={busy}>
            {busy ? "Saving" : "Save Changes"}
          </Button>
        </form>

        <div className="space-y-10">
          <form onSubmit={onPasswordSubmit} className="space-y-4">
            <h2 className="font-display text-xl font-semibold">Password</h2>
            <Field label="New Password" hint="At least 8 characters.">
              <input
                name="password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className={inputClasses}
              />
            </Field>
            {passwordStatus ? (
              <p className="text-sm font-semibold text-ink-muted">
                {passwordStatus}
              </p>
            ) : null}
            <Button type="submit" variant="outline">
              Update Password
            </Button>
          </form>

          <div className="space-y-3 border-t border-surface-line pt-6">
            <h2 className="font-display text-xl font-semibold">Session</h2>
            <p className="text-sm text-ink-muted">
              Signing out clears this browser. Your saved homes and searches
              stay on the account.
            </p>
            <Button variant="outline" onClick={onSignOut}>
              Sign Out
            </Button>
          </div>
        </div>
      </div>
    </AccountShell>
  );
}
