import { useEffect, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  Layers3,
  Link,
  RefreshCw,
  UserPlus,
} from "lucide-react";
import { ApiError, request, save } from "../lib/api";
import type {
  Invitation,
  InvitationPreview,
  Organization,
  Page,
  User,
} from "../lib/types";
import { navigateWorkspace, workspaceLink } from "../lib/navigation";
import { useLanguage } from "../i18n";
import { ErrorNotice } from "./Form";
import { Preferences } from "./Preferences";

export function InvitationManager({
  organization,
}: {
  organization: Organization;
}) {
  const { t, locale, translateMessage } = useLanguage();
  const [data, setData] = useState<Page<Invitation> | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [link, setLink] = useState<{ id: number; url: string } | null>(null);
  const [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState<number | null>(null);
  const path = `/invitations/?organization=${organization.id}`;
  useEffect(() => {
    let active = true;
    request<Page<Invitation>>(path)
      .then((rows) => {
        if (active) setData(rows);
      })
      .catch((failure) => {
        if (active) setError(failure);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [path]);
  async function refresh(target = page) {
    setConfirm(null);
    setLoading(true);
    setError(null);
    setNotice("");
    try {
      const rows = await request<Page<Invitation>>(`${path}&page=${target}`);
      setPage(target);
      setData(rows);
      setLink((current) => {
        const source = rows.results.find((item) => item.id === current?.id);
        return source && source.state !== "ACTIVE" ? null : current;
      });
    } catch (failure) {
      setError(failure);
    } finally {
      setLoading(false);
    }
  }
  async function create() {
    if (busy || loading) return;
    setConfirm(null);
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      const { token, ...invitation } = await save<
        Invitation & { token: string }
      >("/invitations/", { organization: organization.id });
      const url = new URL("/", window.location.origin);
      url.searchParams.set("invite", token);
      setLink({ id: invitation.id, url: url.href });
      if (data?.next || data?.previous) {
        await refresh(1);
      } else {
        setData(
          (current) =>
            current && {
              ...current,
              count: current.count + 1,
              results: [invitation, ...current.results],
            },
        );
      }
      setNotice("Invitation ready. Copy the link before leaving this page.");
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(false);
    }
  }
  async function revoke(id: number) {
    if (busy || loading) return;
    setBusy(true);
    setError(null);
    try {
      const invitation = await save<Invitation>(
        `/invitations/${id}/revoke/`,
        {},
      );
      setData(
        (current) =>
          current && {
            ...current,
            results: current.results.map((item) =>
              item.id === id ? invitation : item,
            ),
          },
      );
      if (link?.id === id) setLink(null);
      setConfirm(null);
      setNotice("Invitation revoked.");
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(false);
    }
  }
  async function copy() {
    if (!link || busy || loading) return;
    setBusy(true);
    try {
      await navigator.clipboard.writeText(link.url);
      setNotice("Invitation link copied.");
    } catch {
      setNotice("Select the invitation link below and copy it manually.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      className="panel invitations-panel"
      aria-labelledby="invitations-heading"
    >
      <div className="panel-heading">
        <h2 id="invitations-heading">
          <UserPlus size={18} /> {t("Invite teammates")}
        </h2>
        <div className="invite-actions">
          <button
            className="icon-button"
            title={t("Refresh invitations")}
            aria-label={t("Refresh invitations")}
            disabled={busy || loading}
            onClick={() => void refresh()}
          >
            <RefreshCw size={16} className={loading ? "spin" : ""} />
          </button>
          <button
            className="button secondary"
            onClick={() => void create()}
            disabled={busy || loading || !data}
          >
            <Link size={16} />
            {t("Create invitation")}
          </button>
        </div>
      </div>
      <div className="invite-details">
        <p className="form-hint">
          {t(
            "Each link lets one person join as a member and expires in 7 days.",
          )}
        </p>
        <ErrorNotice error={error} />
        {notice && (
          <p className="success-notice" role="status">
            {translateMessage(notice)}
          </p>
        )}
        {link && (
          <div className="invite-link">
            <div className="field">
              <label htmlFor="invitation-link">{t("Invitation link")}</label>
              <input
                id="invitation-link"
                readOnly
                value={link.url}
                onFocus={(event) => event.currentTarget.select()}
              />
            </div>
            <button
              className="button secondary"
              onClick={() => void copy()}
              disabled={busy || loading}
            >
              <Copy size={16} />
              {t("Copy invitation link")}
            </button>
          </div>
        )}
        {loading ? (
          <p className="form-hint" role="status">
            {t("Loading invitations…")}
          </p>
        ) : (
          data?.count === 0 && (
            <p className="form-hint">{t("No invitations yet.")}</p>
          )
        )}
      </div>
      <ul className="invitation-list">
        {data?.results.map((invitation) => (
          <li key={invitation.id}>
            <div>
              <strong>{t("Invitation #{id}", { id: invitation.id })}</strong>
              <span
                className={`invite-state state-${invitation.state.toLowerCase()}`}
              >
                {translateMessage(invitation.state.toLowerCase())}
              </span>
              <p>
                {t(invitation.state === "ACTIVE" ? "Expires" : "Created")}{" "}
                <time
                  dateTime={
                    invitation.state === "ACTIVE"
                      ? invitation.expires_at
                      : invitation.created_at
                  }
                >
                  {new Date(
                    invitation.state === "ACTIVE"
                      ? invitation.expires_at
                      : invitation.created_at,
                  ).toLocaleString(locale)}
                </time>
              </p>
            </div>
            {invitation.state === "ACTIVE" && (
              <div className="invite-actions">
                {confirm === invitation.id ? (
                  <>
                    <span>{t("Revoke this link?")}</span>
                    <button
                      className="text-button danger-text"
                      onClick={() => void revoke(invitation.id)}
                      disabled={busy || loading}
                    >
                      {t("Confirm revoke")}
                    </button>
                    <button
                      className="text-button"
                      onClick={() => setConfirm(null)}
                      disabled={busy || loading}
                    >
                      {t("Keep invitation")}
                    </button>
                  </>
                ) : (
                  <button
                    className="text-button danger-text"
                    aria-label={t("Revoke invitation {id}", {
                      id: invitation.id,
                    })}
                    onClick={() => setConfirm(invitation.id)}
                    disabled={busy || loading}
                  >
                    {t("Revoke")}
                  </button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      {(data?.previous || data?.next) && (
        <nav className="invite-pages" aria-label={t("Invitation pages")}>
          <button
            className="button secondary"
            disabled={busy || loading || !data.previous}
            onClick={() => void refresh(page - 1)}
          >
            <ChevronLeft size={16} /> {t("Newer invitations")}
          </button>
          <span>{t("Page {page}", { page })}</span>
          <button
            className="button secondary"
            disabled={busy || loading || !data.next}
            onClick={() => void refresh(page + 1)}
          >
            {t("Older invitations")} <ChevronRight size={16} />
          </button>
        </nav>
      )}
    </section>
  );
}

export function AcceptInvitation({
  token,
  user,
  onLogout,
}: {
  token: string;
  user: User;
  onLogout: () => void;
}) {
  const { t } = useLanguage();
  const [preview, setPreview] = useState<InvitationPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    document.title = t("Team invitation · TeamSync");
  }, [t]);
  useEffect(() => {
    let active = true;
    save<InvitationPreview>("/invitations/preview/", { token })
      .then((result) => {
        if (active) setPreview(result);
      })
      .catch((failure) => {
        if (active) setError(failure);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, attempt]);
  async function join() {
    setBusy(true);
    setError(null);
    try {
      const result = await save<InvitationPreview>("/invitations/accept/", {
        token,
      });
      navigateWorkspace(
        workspaceLink(result.organization, null, "members"),
        true,
      );
    } catch (failure) {
      if (failure instanceof ApiError && [404, 410].includes(failure.status))
        setPreview(null);
      setError(failure);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="connection-screen">
      <div className="standalone-preferences">
        <Preferences />
      </div>
      <div className="panel invitation-card">
        <div className="brand">
          <span className="brand-mark">
            <Layers3 size={22} />
          </span>
          TeamSync
        </div>
        <div>
          <p className="eyebrow">{t("Team invitation")}</p>
          <h1>{preview?.organization_name ?? t("Join your team")}</h1>
          <p className="form-hint">
            {t("Signed in as")} <strong>{user.username}</strong>.
          </p>
        </div>
        <ErrorNotice error={error} />
        {loading ? (
          <p role="status">{t("Opening invitation…")}</p>
        ) : preview ? (
          <>
            <p>
              {t(
                preview.already_member
                  ? "You already belong to this team."
                  : "Join as a member to work on this team’s projects and tasks.",
              )}
            </p>
            <button
              className="button primary"
              disabled={busy}
              onClick={() => void join()}
            >
              {t(
                preview.already_member
                  ? busy
                    ? "Opening…"
                    : "Open team"
                  : busy
                    ? "Joining…"
                    : "Join team",
              )}
              <ArrowRight size={16} />
            </button>
          </>
        ) : (
          <button
            className="button secondary"
            onClick={() => {
              setError(null);
              setLoading(true);
              setAttempt((value) => value + 1);
            }}
          >
            {t("Try again")}
          </button>
        )}
        <div className="invitation-footer">
          <button className="text-button" disabled={busy} onClick={onLogout}>
            {t("Use another account")}
          </button>
          <button
            className="text-button"
            disabled={busy}
            onClick={() => navigateWorkspace("/", true)}
          >
            {t("Go to my workspace")}
          </button>
        </div>
      </div>
    </main>
  );
}
