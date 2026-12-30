import { useEffect, useState } from "react";
import { Layers3, LoaderCircle } from "lucide-react";
import {
  clearSession,
  getDemoExpiration,
  hasSession,
  logout,
  request,
} from "./lib/api";
import type { User } from "./lib/types";
import { RecoveryConfirmation, type RecoveryLink } from "./components/Recovery";
import { AuthScreen } from "./components/AuthScreen";
import { ErrorNotice } from "./components/Form";
import { AcceptInvitation } from "./components/Invitations";
import { navigateWorkspace, useWorkspaceLocation } from "./lib/navigation";
import { Workspace } from "./components/Workspace";
import { LanguageContext, useLanguage, useLanguagePreference } from "./i18n";
import { ServerStatus } from "./components/ServerStatus";
import { Preferences } from "./components/Preferences";

export default function App() {
  const preference = useLanguagePreference();
  return (
    <LanguageContext.Provider value={preference}>
      <ServerStatus />
      <Session />
    </LanguageContext.Provider>
  );
}

function Session() {
  const { t } = useLanguage();
  const [recoveryLink, setRecoveryLink] = useState<RecoveryLink | null>(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const action = params.get("action");
    return action === "reset" || action === "verify"
      ? {
          action,
          token: params.get("token") || "",
          uid: params.get("uid") || "",
        }
      : null;
  });
  useEffect(() => {
    if (recoveryLink)
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
  }, [recoveryLink]);
  const location = useWorkspaceLocation();
  const inviteParams = new URL(location, window.location.origin).searchParams;
  const inviteValues = inviteParams.getAll("invite");
  const inviteToken = inviteValues.length
    ? inviteValues.length === 1 && /^[A-Za-z0-9_-]{43}$/.test(inviteValues[0])
      ? inviteValues[0]
      : "invalid"
    : null;
  const [user, setUser] = useState<User | null>(null);
  const [restoring, setRestoring] = useState(hasSession);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const signedOut = (event: Event) => {
      if (
        (event as CustomEvent<boolean>).detail &&
        !new URLSearchParams(window.location.search).has("invite")
      )
        navigateWorkspace("/", true);
      setUser(null);
      setRestoring(false);
      setError(null);
    };
    window.addEventListener("teamsync:signed-out", signedOut);
    return () => window.removeEventListener("teamsync:signed-out", signedOut);
  }, []);
  useEffect(() => {
    if (!hasSession()) return;
    let active = true;
    request<User>("/me/")
      .then((result) => {
        if (active) setUser(result);
      })
      .catch((failure) => {
        if (active && hasSession()) setError(failure);
      })
      .finally(() => {
        if (active) setRestoring(false);
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  useEffect(() => {
    if (!user?.is_demo) return;
    const timeLeft = getDemoExpiration() - Date.now();
    if (!Number.isFinite(timeLeft)) return;
    const timer = window.setTimeout(clearSession, Math.max(timeLeft, 0));
    return () => window.clearTimeout(timer);
  }, [user?.is_demo]);
  const signOut = () => {
    setSigningOut(true);
    void logout()
      .catch(setError)
      .finally(() => setSigningOut(false));
  };
  if (recoveryLink)
    return (
      <RecoveryConfirmation
        link={recoveryLink}
        onClose={() => {
          setRecoveryLink(null);
          setError(null);
          setRestoring(hasSession());
          setAttempt((value) => value + 1);
        }}
      />
    );
  if (restoring || error)
    return (
      <main className="connection-screen">
        <div className="standalone-preferences">
          <Preferences />
        </div>
        <div className="brand">
          <span className="brand-mark">
            <Layers3 size={23} />
          </span>
          TeamSync
        </div>
        {restoring ? (
          <p>
            <LoaderCircle className="spin" size={20} />{" "}
            {t("Opening your workspace…")}
          </p>
        ) : (
          <>
            <ErrorNotice error={error} />
            <button
              className="button primary"
              onClick={() => {
                setError(null);
                setRestoring(true);
                setAttempt(attempt + 1);
              }}
            >
              {t("Try again")}
            </button>
            <button className="text-button" onClick={clearSession}>
              {t("Back to sign in")}
            </button>
          </>
        )}
      </main>
    );
  if (user?.is_demo && inviteToken)
    return (
      <main className="connection-screen">
        <div className="standalone-preferences">
          <Preferences />
        </div>
        <h1>{t("Sign in to join this team")}</h1>
        <p>{t("Exit the demo to continue with your TeamSync account.")}</p>
        <button
          className="button primary"
          disabled={signingOut}
          onClick={signOut}
        >
          {t("Exit demo")}
        </button>
      </main>
    );
  return user ? (
    inviteToken ? (
      <AcceptInvitation
        key={`${user.id}:${inviteToken}`}
        token={inviteToken}
        user={user}
        onLogout={signOut}
      />
    ) : (
      <Workspace
        user={user}
        onUserChanged={setUser}
        onLogout={signOut}
        signingOut={signingOut}
      />
    )
  ) : (
    <AuthScreen
      allowDemo={!inviteToken}
      onLogin={(value) => {
        if (value.is_demo) navigateWorkspace("/", true);
        setError(null);
        setUser(value);
      }}
    />
  );
}
