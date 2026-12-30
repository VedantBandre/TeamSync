import { useLanguage } from "../i18n";
import { Avatar } from "./Avatar";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight,
  CircleCheck,
  CircleDashed,
  CircleDot,
  Layers3,
  LoaderCircle,
} from "lucide-react";
import { login, request, startDemo } from "../lib/api";
import type { User } from "../lib/types";
import { ForgotPassword } from "./Recovery";
import { ErrorNotice, Field, SubmitButton } from "./Form";
import { PasswordInput } from "./PasswordInput";
import { Preferences } from "./Preferences";

const preview = [
  {
    icon: CircleDashed,
    stage: "To do",
    task: "Review release notes",
    owner: "Sam Rivera",
  },
  {
    icon: CircleDot,
    stage: "In progress",
    task: "Test tickets on mobile",
    owner: "Theo Morgan",
  },
  {
    icon: CircleCheck,
    stage: "Done",
    task: "Paginate the ticket API",
    owner: "Maya Chen",
  },
] as const;

function BoardPreview() {
  const { t } = useLanguage();
  return (
    <div className="board-preview" aria-hidden="true">
      {preview.map(({ icon: Icon, stage, task, owner }) => (
        <div className="preview-task" key={stage}>
          <span>
            <Icon size={16} />
            {t(stage)}
          </span>
          <strong>{t(task)}</strong>
          <span>
            <Avatar name={owner} />
            {owner}
          </span>
        </div>
      ))}
    </div>
  );
}

export function AuthScreen({
  onLogin,
  allowDemo,
}: {
  onLogin: (user: User) => void;
  allowDemo: boolean;
}) {
  const { t } = useLanguage();
  const [forgot, setForgot] = useState(false);
  const [register, setRegister] = useState(false);
  useEffect(() => {
    const page = forgot
      ? "Reset password"
      : register
        ? "Create account"
        : "Sign in";
    document.title = `${t(page)} · TeamSync`;
  }, [forgot, register, t]);
  const [busy, setBusy] = useState<"account" | "demo" | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [demoError, setDemoError] = useState<unknown>(null);
  const [registered, setRegistered] = useState(false);
  const showDemo = allowDemo && !register && !registered;
  async function openDemo() {
    setBusy("demo");
    setDemoError(null);
    setError(null);
    try {
      onLogin(await startDemo());
    } catch (failure) {
      setDemoError(failure);
    } finally {
      setBusy(null);
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy("account");
    setError(null);
    setDemoError(null);
    try {
      const username = String(form.get("username")).trim();
      const password = String(form.get("password"));
      if (register) {
        await request(
          "/register/",
          {
            method: "POST",
            body: JSON.stringify({
              username,
              password,
              email: String(form.get("email") || "").trim(),
            }),
          },
          false,
        );
        setRegister(false);
        setRegistered(true);
        return;
      }
      await login(username, password);
      onLogin(await request<User>("/me/"));
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(null);
    }
  }
  return (
    <main className="auth-page">
      <section className="auth-story">
        <div className="brand">
          <span className="brand-mark">
            <Layers3 size={23} />
          </span>
          <span className="brand-name">TeamSync</span>
        </div>
        <div className="auth-story-content">
          <h1>
            {t("A little less chaos.")}
            <br />
            {t("A lot more progress.")}
          </h1>
          <BoardPreview />
        </div>
      </section>
      <div className="auth-toolbar">
        <Preferences />
      </div>
      <section className="auth-form-section">
        <div className="auth-form-card">
          {forgot ? (
            <ForgotPassword onBack={() => setForgot(false)} />
          ) : (
            <>
              <header>
                <h2>
                  {register ? t("Create your account.") : t("Welcome back.")}
                </h2>
                {!registered && (
                  <p className="muted">
                    {register
                      ? t("Choose a username and password for TeamSync.")
                      : showDemo
                        ? t("Sign in or explore E-Corp’s project board.")
                        : t("Sign in to view your team invitation.")}
                  </p>
                )}
              </header>
              {registered && (
                <p role="status" className="success-notice">
                  {t("Your account is ready. Sign in to continue.")}
                </p>
              )}
              {showDemo && (
                <div className="auth-demo">
                  <ErrorNotice error={demoError} />
                  <button
                    className="button primary"
                    type="button"
                    disabled={busy !== null}
                    onClick={() => void openDemo()}
                  >
                    {busy === "demo" ? t("Opening demo…") : t("Try a demo")}
                    {busy === "demo" ? (
                      <LoaderCircle size={17} className="spin" />
                    ) : (
                      <ArrowRight size={17} />
                    )}
                  </button>
                  <p className="form-hint">
                    {t("Private demo · Up to two hours · No sign-up needed")}
                  </p>
                  <div className="auth-divider">{t("Account sign-in")}</div>
                </div>
              )}
              <form
                key={register || registered ? "registration" : "signin"}
                onSubmit={submit}
                aria-label={register ? t("Create account") : t("Sign in")}
              >
                <ErrorNotice error={error} />
                <Field label={t("Username")} name="username" error={error}>
                  <input
                    id="username"
                    name="username"
                    required
                    maxLength={150}
                    autoComplete="username"
                    autoFocus={!allowDemo || register}
                    disabled={busy !== null}
                    aria-describedby="username-error"
                  />
                </Field>
                {register && (
                  <Field
                    label={t("Email (optional)")}
                    name="email"
                    error={error}
                  >
                    <input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      disabled={busy !== null}
                      aria-describedby="email-error"
                    />
                  </Field>
                )}
                <Field label={t("Password")} name="password" error={error}>
                  <PasswordInput
                    id="password"
                    name="password"
                    maxLength={256}
                    required
                    autoComplete={
                      register ? "new-password" : "current-password"
                    }
                    disabled={busy !== null}
                    aria-describedby={
                      register
                        ? "password-hint password-error"
                        : "password-error"
                    }
                  />
                  {!register && (
                    <button
                      className="text-button auth-forgot"
                      type="button"
                      disabled={busy !== null}
                      onClick={() => {
                        setError(null);
                        setDemoError(null);
                        setRegistered(false);
                        setForgot(true);
                      }}
                    >
                      {t("Forgot password?")}
                    </button>
                  )}
                  {register && (
                    <p className="form-hint" id="password-hint">
                      {t(
                        "Use at least 8 characters. Avoid common passwords and your username.",
                      )}
                    </p>
                  )}
                </Field>
                <SubmitButton
                  busy={busy === "account"}
                  busyLabel={
                    register ? t("Creating account…") : t("Signing in…")
                  }
                  disabled={busy === "demo"}
                >
                  {register ? t("Create account") : t("Sign in")}
                </SubmitButton>
              </form>
              <p className="auth-switch">
                {register
                  ? t("Already have an account?")
                  : t("New to TeamSync?")}{" "}
                <button
                  className="text-button"
                  type="button"
                  disabled={busy !== null}
                  onClick={() => {
                    setRegister(!register);
                    setError(null);
                    setDemoError(null);
                    setRegistered(false);
                  }}
                >
                  {register ? t("Sign in") : t("Create an account")}
                </button>
              </p>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
