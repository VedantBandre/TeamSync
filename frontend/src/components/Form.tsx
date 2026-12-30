import type { ReactNode } from "react";
import { AlertCircle, LoaderCircle } from "lucide-react";
import { ApiError } from "../lib/api";
import { useLanguage } from "../i18n";

export function ErrorNotice({ error }: { error: unknown }) {
  const { translateMessage } = useLanguage();
  if (!error) return null;
  const text =
    error instanceof Error
      ? error.message
      : "Something went wrong. Please try again.";
  return (
    <div className="error-notice" role="alert">
      <AlertCircle size={18} />
      <span>{translateMessage(text)}</span>
    </div>
  );
}
export function Field({
  label,
  name,
  error,
  children,
}: {
  label: string;
  name: string;
  error?: unknown;
  children: ReactNode;
}) {
  const { translateMessage } = useLanguage();
  const message = error instanceof ApiError ? error.fields[name] : undefined;
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {children}
      {message && (
        <p className="field-error" id={`${name}-error`}>
          {translateMessage(message)}
        </p>
      )}
    </div>
  );
}
export function SubmitButton({
  busy,
  busyLabel,
  children,
  disabled = false,
}: {
  disabled?: boolean;
  busy: boolean;
  busyLabel?: string;
  children: ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <button
      className="button primary"
      type="submit"
      disabled={busy || disabled}
    >
      {busy && <LoaderCircle size={16} className="spin" />}
      {busy ? (busyLabel ?? t("Saving…")) : children}
    </button>
  );
}
