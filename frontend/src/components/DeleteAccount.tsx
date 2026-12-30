import { useLanguage } from "../i18n";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import type { User } from "../lib/types";
import { clearSession, request, save } from "../lib/api";
import { Dialog } from "./Dialog";
import { ErrorNotice, Field } from "./Form";
import { PasswordInput } from "./PasswordInput";

interface DeletionCheck {
  can_delete: boolean;
  blocked_teams: { id: number; name: string }[];
}
export function DeleteAccount({ user }: { user: User }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [check, setCheck] = useState<DeletionCheck | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  async function inspect() {
    setBusy(true);
    setCheck(null);
    setError(null);
    try {
      setCheck(await request<DeletionCheck>("/account/deletion/"));
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="panel account-panel account-danger"
      aria-labelledby="delete-account-heading"
    >
      <div>
        <h2 id="delete-account-heading">{t("Delete account")}</h2>
        <p className="muted">
          {t(
            "Permanently remove your profile and sign out on all devices. Your team keeps shared tasks and comments.",
          )}
        </p>
      </div>
      <button
        className="button danger"
        onClick={() => {
          setOpen(true);
          void inspect();
        }}
      >
        <Trash2 size={16} /> {t("Delete my account")}
      </button>
      {open && (
        <Dialog
          title={t("Delete your account?")}
          busy={busy}
          onClose={() => {
            if (!busy) setOpen(false);
          }}
        >
          <p>
            {t(
              "This cannot be undone. Your profile photo, recovery email and login sessions will be removed. Shared tasks and comments remain, attributed to “Deleted member”. Teams you created transfer to another admin.",
            )}
          </p>
          <ErrorNotice error={error} />
          {busy && !check && <p role="status">{t("Checking your teams…")}</p>}
          {check && !check.can_delete && (
            <div className="deletion-blockers" role="status">
              <p>
                {t(
                  "You are the only admin for these teams. Promote another admin, or explicitly delete each team first:",
                )}
              </p>
              <ul>
                {check.blocked_teams.map((team) => (
                  <li key={team.id}>
                    <a href={`/?team=${team.id}&view=members`}>{team.name}</a>
                  </li>
                ))}
              </ul>
              <button
                className="button secondary"
                onClick={() => void inspect()}
                disabled={busy}
              >
                {t("Check again")}
              </button>
            </div>
          )}
          {!check && !busy && (
            <button className="text-button" onClick={() => void inspect()}>
              {t("Try checking again")}
            </button>
          )}
          {check?.can_delete && (
            <form
              aria-label={t("Delete account")}
              onSubmit={async (event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                setBusy(true);
                setError(null);
                try {
                  await save("/account/deletion/", {
                    current_password: form.get("deletion_password"),
                    confirm_username: form.get("confirm_username"),
                  });
                  window.history.replaceState(null, "", "/");
                  clearSession();
                } catch (failure) {
                  setError(failure);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <fieldset className="deletion-fields" disabled={busy}>
                <Field
                  label={t("Current password to delete account")}
                  name="deletion_password"
                >
                  <PasswordInput
                    label={t("deletion password")}
                    id="deletion_password"
                    name="deletion_password"
                    maxLength={256}
                    autoComplete="current-password"
                    required
                  />
                </Field>
                <Field
                  label={t("Type {name} to confirm", { name: user.username })}
                  name="confirm_username"
                  error={error}
                >
                  <input
                    id="confirm_username"
                    name="confirm_username"
                    maxLength={150}
                    autoComplete="off"
                    required
                    pattern={user.username.replace(
                      /[.*+?^${}()|[\]\\]/g,
                      "\\$&",
                    )}
                  />
                </Field>
              </fieldset>
              <div className="dialog-actions">
                <button
                  type="button"
                  disabled={busy}
                  className="button secondary"
                  onClick={() => setOpen(false)}
                >
                  {t("Cancel")}
                </button>
                <button type="submit" className="button danger" disabled={busy}>
                  {busy ? t("Deleting…") : t("Permanently delete account")}
                </button>
              </div>
            </form>
          )}
        </Dialog>
      )}
    </section>
  );
}
