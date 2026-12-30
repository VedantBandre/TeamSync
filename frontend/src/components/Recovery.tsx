import { useLanguage } from "../i18n";
import { useEffect, useState } from "react";
import { ArrowLeft, Layers3 } from "lucide-react";
import { clearSession, request } from "../lib/api";
import { ErrorNotice, Field, SubmitButton } from "./Form";
import { PasswordInput } from "./PasswordInput";
import { Preferences } from "./Preferences";

export function ForgotPassword({ onBack }: { onBack: () => void }) {
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [sent, setSent] = useState(false);
  return (
    <>
      <header>
        <h2>{sent ? t("Check your inbox.") : t("Reset your password.")}</h2>
        {!sent && (
          <p className="muted">
            {t("Enter the recovery email you verified in My Account.")}
          </p>
        )}
      </header>
      {sent ? (
        <p role="status" className="success-notice">
          {t(
            "If this is a verified recovery email, a reset link will arrive shortly. Check your spam folder too.",
          )}
        </p>
      ) : (
        <form
          aria-label={t("Request password reset")}
          onSubmit={async (event) => {
            event.preventDefault();
            const email = new FormData(event.currentTarget).get("reset_email");
            setBusy(true);
            setError(null);
            try {
              await request(
                "/password/reset/request/",
                { method: "POST", body: JSON.stringify({ email }) },
                false,
              );
              setSent(true);
            } catch (failure) {
              setError(failure);
            } finally {
              setBusy(false);
            }
          }}
        >
          <ErrorNotice error={error} />
          <Field label={t("Recovery email")} name="reset_email" error={error}>
            <input
              id="reset_email"
              name="reset_email"
              type="email"
              autoComplete="email"
              required
              disabled={busy}
              autoFocus
            />
          </Field>
          <SubmitButton busy={busy} busyLabel={t("Sending…")}>
            {t("Send reset link")}
          </SubmitButton>
        </form>
      )}
      <p className="auth-switch">
        <button className="text-button" disabled={busy} onClick={onBack}>
          <ArrowLeft size={16} />
          {t("Back to sign in")}
        </button>
      </p>
    </>
  );
}

export interface RecoveryLink {
  action: string;
  token: string;
  uid: string;
}

export function RecoveryConfirmation({
  link,
  onClose,
}: {
  link: RecoveryLink;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [done, setDone] = useState(false);
  const reset = link.action === "reset";
  useEffect(() => {
    document.title = `${reset ? t("Reset password") : t("Verify email")} · TeamSync`;
  }, [reset, t]);
  return (
    <main className="auth-page recovery-page">
      <div className="auth-toolbar">
        <Preferences />
      </div>
      <section className="auth-form-section">
        <div className="auth-form-card">
          <div className="brand">
            <span className="brand-mark">
              <Layers3 size={23} />
            </span>
            <span className="brand-name">TeamSync</span>
          </div>
          <header>
            <h1>
              {done
                ? reset
                  ? t("Password changed.")
                  : t("Email verified.")
                : reset
                  ? t("Choose a new password.")
                  : t("Verify your recovery email.")}
            </h1>
            {!done && (
              <p className="muted">
                {reset
                  ? t("Changing your password signs you out on every device.")
                  : t("Confirm that you requested this email verification.")}
              </p>
            )}
          </header>
          {done ? (
            <p role="status" className="success-notice">
              {reset
                ? t("Password updated. Sign in with your new password.")
                : t("Your recovery email is verified.")}
            </p>
          ) : (
            <form
              aria-label={reset ? t("Reset password") : t("Verify email")}
              onSubmit={async (event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                setBusy(true);
                setError(null);
                try {
                  await request(
                    reset
                      ? "/password/reset/confirm/"
                      : "/email/verify/confirm/",
                    {
                      method: "POST",
                      body: JSON.stringify({
                        token: link.token,
                        ...(reset
                          ? {
                              uid: link.uid,
                              new_password: form.get("reset_password"),
                              confirm_password: form.get("reset_confirm"),
                            }
                          : {}),
                      }),
                    },
                    false,
                  );
                  if (reset) clearSession();
                  setDone(true);
                } catch (failure) {
                  setError(failure);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <ErrorNotice error={error} />
              {reset &&
                [
                  [t("New password"), "reset_password"],
                  [t("Confirm new password"), "reset_confirm"],
                ].map(([label, name]) => (
                  <Field key={name} label={label} name={name} error={error}>
                    <PasswordInput
                      label={label}
                      id={name}
                      name={name}
                      required
                      maxLength={256}
                      autoComplete="new-password"
                      disabled={busy}
                    />
                  </Field>
                ))}
              <SubmitButton
                busy={busy}
                busyLabel={reset ? t("Resetting password…") : t("Verifying…")}
              >
                {reset ? t("Reset password") : t("Verify email")}
              </SubmitButton>
            </form>
          )}
          <p className="auth-switch">
            <button
              className={done ? "button primary" : "text-button"}
              disabled={busy}
              onClick={onClose}
            >
              {t("Continue to TeamSync")}
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}
