import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Check, Layers3, LoaderCircle } from "lucide-react";
import { login, request, startDemo } from "../lib/api";
import type { User } from "../lib/types";
import { ForgotPassword } from "./Recovery";
import { ErrorNotice, Field, SubmitButton } from "./Form";

export function AuthScreen({
  onLogin,
  allowDemo,
}: {
  onLogin: (user: User) => void;
  allowDemo: boolean;
}) {
  useEffect(() => {
    document.title = "Sign in · TeamSync";
  }, []);
  const [forgot, setForgot] = useState(false);
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState<"account" | "demo" | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [demoError, setDemoError] = useState<unknown>(null);
  const [registered, setRegistered] = useState(false);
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
        <a className="brand" href="/">
          <span className="brand-mark">
            <Layers3 size={23} />
          </span>
          TeamSync
        </a>
        <div className="auth-story-content">
          <p className="eyebrow">GOOD WORK STARTS TOGETHER</p>
          <h1>
            A little less chaos.
            <br />
            <em>A lot more progress.</em>
          </h1>
          <p>
            Bring your people, projects, and next steps into one shared
            workspace.
          </p>
          <div className="story-board" aria-hidden="true">
            <div className="story-board-top">
              <span className="mini-dot" />
              Your team's next chapter <span>•••</span>
            </div>
            <div className="story-columns">
              <div>
                <small>TO DO</small>
                <div className="story-task">
                  Find the next big idea
                  <span className="tiny-line" />
                </div>
              </div>
              <div>
                <small>IN PROGRESS</small>
                <div className="story-task">
                  Make something great
                  <span className="tiny-line" />
                </div>
              </div>
              <div>
                <small>DONE</small>
                <div className="story-task finished">
                  <Check size={15} /> Take the first step
                </div>
              </div>
            </div>
          </div>
        </div>
        <p className="auth-footnote">A shared plan. A clear next step.</p>
      </section>
      <section className="auth-form-section">
        <div className="auth-form-card">
          {forgot ? (
            <ForgotPassword onBack={() => setForgot(false)} />
          ) : (
            <>
              <span className="small-label">
                YOUR WORKSPACE, READY WHEN YOU ARE
              </span>
              <h2>{register ? "Start working together." : "Welcome back."}</h2>
              <p className="muted">
                {register
                  ? "Create your account, then bring your team along."
                  : "Sign in and pick up where your team left off."}
              </p>
              {registered && (
                <p role="status" className="success-notice">
                  Your account is ready. Sign in, then verify a recovery email
                  in My Account.
                </p>
              )}
              {allowDemo && !register && (
                <div className="auth-demo">
                  <ErrorNotice error={demoError} />
                  <button
                    className="button secondary"
                    type="button"
                    disabled={busy !== null}
                    onClick={() => void openDemo()}
                  >
                    {busy === "demo" ? "Opening demo…" : "Try a demo"}
                    {busy === "demo" ? (
                      <LoaderCircle size={17} className="spin" />
                    ) : (
                      <ArrowRight size={17} />
                    )}
                  </button>
                  <p className="form-hint">
                    Explore a sample workspace without signing up.
                  </p>
                </div>
              )}
              <form
                onSubmit={submit}
                aria-label={register ? "Create account" : "Sign in"}
              >
                <ErrorNotice error={error} />
                <Field label="Username" name="username" error={error}>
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
                  <Field label="Email (optional)" name="email" error={error}>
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
                <Field label="Password" name="password" error={error}>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    maxLength={256}
                    required
                    autoComplete={
                      register ? "new-password" : "current-password"
                    }
                    disabled={busy !== null}
                    aria-describedby="password-error"
                  />
                </Field>
                {register && (
                  <p className="form-hint">
                    Use at least 8 characters. Avoid common passwords and your
                    username.
                  </p>
                )}
                <SubmitButton
                  busy={busy === "account"}
                  disabled={busy === "demo"}
                >
                  {register ? "Create account" : "Sign in"}
                  <ArrowRight size={17} />
                </SubmitButton>
              </form>
              <p className="auth-switch">
                {register ? "Already have an account?" : "New to TeamSync?"}{" "}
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
                  {register ? "Sign in" : "Create an account"}
                </button>
              </p>
              {!register && (
                <button
                  className="text-button auth-forgot"
                  disabled={busy !== null}
                  onClick={() => setForgot(true)}
                >
                  Forgot password?
                </button>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
