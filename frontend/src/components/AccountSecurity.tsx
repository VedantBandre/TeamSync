import { useLanguage } from "../i18n";
import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import type { User } from "../lib/types";
import { clearSession, save } from "../lib/api";
import { ErrorNotice, Field, SubmitButton } from "./Form";
import { PasswordInput } from "./PasswordInput";

export function AccountSecurity({ user }: { user: User }) {
  const { t } = useLanguage();
  const [busy, setBusy] = useState<"email" | "password" | null>(null);
  const [emailError, setEmailError] = useState<unknown>(null);
  const [passwordError, setPasswordError] = useState<unknown>(null);
  const [sent, setSent] = useState(false);
  const recoveryAvailable = user.email_recovery_available !== false;
  return (
    <section className="panel account-panel" aria-labelledby="security-heading">
      <h2 id="security-heading">
        <ShieldCheck size={18} /> {t("Security and recovery")}
      </h2>
      <p className="muted">
        {!recoveryAvailable
          ? t(
              "Email recovery is not configured yet. You can still change your password below.",
            )
          : user.email_verified
            ? t("Verified recovery email: {email}", { email: user.email })
            : t(
                "Add and verify a recovery email so you can reset a forgotten password.",
              )}
      </p>
      {recoveryAvailable && (
        <form
          aria-label={t("Verify recovery email")}
          onSubmit={async (event) => {
            event.preventDefault();
            const element = event.currentTarget;
            const form = new FormData(element);
            setBusy("email");
            setEmailError(null);
            setSent(false);
            try {
              await save("/email/verify/request/", {
                email: form.get("recovery_email"),
                password: form.get("verify_password"),
              });
              setSent(true);
              element.reset();
            } catch (failure) {
              setEmailError(failure);
            } finally {
              setBusy(null);
            }
          }}
        >
          <fieldset className="account-fields" disabled={busy !== null}>
            <Field label={t("Recovery email")} name="recovery_email">
              <input
                id="recovery_email"
                name="recovery_email"
                type="email"
                required
                autoComplete="email"
                defaultValue={user.email}
              />
            </Field>
            <Field label={t("Password to verify email")} name="verify_password">
              <PasswordInput
                label={t("Password to verify email")}
                id="verify_password"
                name="verify_password"
                required
                autoComplete="current-password"
                maxLength={256}
              />
            </Field>
          </fieldset>
          <ErrorNotice error={emailError} />
          {sent && (
            <p role="status" className="success-notice">
              {t(
                "Check your inbox and confirm the verification link. It expires in one hour.",
              )}
            </p>
          )}
          <SubmitButton
            busy={busy === "email"}
            busyLabel={t("Sending…")}
            disabled={busy !== null}
          >
            {t("Send verification email")}
          </SubmitButton>
        </form>
      )}
      <form
        className="account-section"
        aria-label={t("Change password")}
        onSubmit={async (event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          setBusy("password");
          setPasswordError(null);
          try {
            await save("/password/change/", {
              current_password: form.get("current_password"),
              new_password: form.get("new_password"),
              confirm_password: form.get("confirm_password"),
            });
            clearSession();
          } catch (failure) {
            setPasswordError(failure);
          } finally {
            setBusy(null);
          }
        }}
      >
        <div>
          <h3>{t("Change password")}</h3>
          <p className="muted">
            {t("Changing your password signs you out on every device.")}
          </p>
        </div>
        <fieldset
          className="account-fields password-fields"
          disabled={busy !== null}
        >
          {[
            [t("Current password"), "current_password"],
            [t("New password"), "new_password"],
            [t("Confirm new password"), "confirm_password"],
          ].map(([label, name]) => (
            <Field key={name} label={label} name={name} error={passwordError}>
              <PasswordInput
                label={label}
                id={name}
                name={name}
                required
                maxLength={256}
                autoComplete={
                  name === "current_password"
                    ? "current-password"
                    : "new-password"
                }
              />
            </Field>
          ))}
        </fieldset>
        <ErrorNotice error={passwordError} />
        <SubmitButton
          busy={busy === "password"}
          busyLabel={t("Changing password…")}
          disabled={busy !== null}
        >
          {t("Change password and sign out")}
        </SubmitButton>
      </form>
    </section>
  );
}
