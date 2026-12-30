import { useLanguage } from "../i18n";
import { Avatar } from "./Avatar";
import { useRef, useState } from "react";
import { Camera, Check, UserRound } from "lucide-react";
import type { User } from "../lib/types";
import { save } from "../lib/api";
import { AccountSecurity } from "./AccountSecurity";
import { DeleteAccount } from "./DeleteAccount";
import { ErrorNotice, SubmitButton } from "./Form";

export function Account({
  user,
  onSaved,
}: {
  user: User;
  onSaved: (user: User) => void;
}) {
  const { t } = useLanguage();
  const [name, setName] = useState(user.display_name || "");
  const [nickname, setNickname] = useState(user.nickname || "");
  const [status, setStatus] = useState(user.status || "");
  const [emoji, setEmoji] = useState(user.status_emoji || "");
  const [avatar, setAvatar] = useState<string | null>(user.avatar || null);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [saved, setSaved] = useState(false);
  const photoVersion = useRef(0);
  const changed = () => setSaved(false);
  return (
    <>
      <header className="page-header account-header">
        <div>
          <h1>{t("My Account")}</h1>
          <p className="muted">
            {t("Signed in as")} <strong>{user.username}</strong>
            {user.email && <> · {user.email}</>}
          </p>
        </div>
        <span className="account-id">
          {t("Member ID")} <strong>{user.id}</strong>
        </span>
      </header>
      <div className="account-grid">
        <form
          className="panel account-panel"
          aria-labelledby="profile-heading"
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            setSaved(false);
            setError(null);
            try {
              const result = await save<User>(
                "/me/",
                {
                  display_name: name,
                  nickname,
                  status,
                  status_emoji: emoji,
                  avatar,
                },
                "PATCH",
              );
              onSaved(result);
              setName(result.display_name || "");
              setNickname(result.nickname || "");
              setStatus(result.status || "");
              setEmoji(result.status_emoji || "");
              setAvatar(result.avatar || null);
              setSaved(true);
            } catch (failure) {
              setError(failure);
            } finally {
              setBusy(false);
            }
          }}
        >
          <h2 id="profile-heading">
            <UserRound size={18} /> {t("Profile")}
          </h2>
          <fieldset disabled={busy || reading}>
            <div className="account-photo-row">
              <Avatar
                className="account-avatar"
                photo={avatar}
                alt={t("Profile photo preview")}
                name={name || nickname || user.username}
              />
              <div>
                <div className="photo-actions">
                  <label className="button secondary photo-picker">
                    <Camera size={16} /> {t("Profile photo")}
                    <input
                      id="profile-photo"
                      type="file"
                      aria-describedby="photo-format"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={async (event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        if (!file) return;
                        const version = ++photoVersion.current;
                        changed();
                        setError(null);
                        if (
                          file.size > 2 * 1024 * 1024 ||
                          !["image/jpeg", "image/png", "image/webp"].includes(
                            file.type,
                          )
                        ) {
                          setError(
                            new Error(
                              "Choose a JPEG, PNG, or WebP photo under 2 MB.",
                            ),
                          );
                          return;
                        }
                        setReading(true);
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (version === photoVersion.current) {
                            setAvatar(String(reader.result));
                            setReading(false);
                          }
                        };
                        reader.onerror = () => {
                          if (version === photoVersion.current) {
                            setError(new Error("Could not read this photo."));
                            setReading(false);
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                  {avatar && (
                    <button
                      className="text-button"
                      type="button"
                      onClick={() => {
                        photoVersion.current++;
                        setAvatar(null);
                        setError(null);
                        changed();
                      }}
                    >
                      {t("Remove photo")}
                    </button>
                  )}
                </div>
                <p id="photo-format" className="form-hint">
                  {t("JPEG, PNG or WebP up to 2 MB. Cropped to a square.")}
                </p>
              </div>
            </div>
            <div className="account-fields">
              <div className="field">
                <label htmlFor="display-name">{t("Display name")}</label>
                <input
                  id="display-name"
                  value={name}
                  maxLength={80}
                  onChange={(e) => {
                    setName(e.target.value);
                    changed();
                  }}
                  placeholder={t("Your name")}
                  autoComplete="name"
                />
              </div>
              <div className="field">
                <label htmlFor="nickname">{t("Nickname")}</label>
                <input
                  id="nickname"
                  value={nickname}
                  maxLength={40}
                  onChange={(e) => {
                    setNickname(e.target.value);
                    changed();
                  }}
                  placeholder={t("Your nickname")}
                  autoComplete="nickname"
                />
              </div>
            </div>
          </fieldset>
          <fieldset className="account-section" disabled={busy || reading}>
            <div className="account-status-heading">
              <h3>{t("Team status")}</h3>
              <button
                className="text-button"
                type="button"
                disabled={!emoji && !status}
                onClick={() => {
                  setEmoji("");
                  setStatus("");
                  changed();
                }}
              >
                {t("Clear status")}
              </button>
            </div>
            <p className="muted">
              {t("Teammates can see your status until you change or clear it.")}
            </p>
            <div className="status-presets">
              {(
                [
                  ["💻", "Focusing"],
                  ["🌴", "Away"],
                  ["💬", "Available"],
                ] as const
              ).map(([icon, key]) => {
                const text = t(key);
                return (
                  <button
                    className="button secondary"
                    key={key}
                    type="button"
                    aria-pressed={emoji === icon && status === text}
                    onClick={() => {
                      setEmoji(icon);
                      setStatus(text);
                      changed();
                    }}
                  >
                    {icon} {text}
                  </button>
                );
              })}
            </div>
            <div className="account-fields status-fields">
              <div className="field">
                <label htmlFor="status-emoji">{t("Status emoji")}</label>
                <input
                  id="status-emoji"
                  value={emoji}
                  maxLength={16}
                  onChange={(e) => {
                    setEmoji(e.target.value);
                    changed();
                  }}
                  placeholder="💬"
                />
              </div>
              <div className="field">
                <label htmlFor="profile-status">{t("Status")}</label>
                <input
                  id="profile-status"
                  value={status}
                  maxLength={120}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    changed();
                  }}
                  placeholder={t("What’s happening?")}
                />
              </div>
            </div>
          </fieldset>
          <ErrorNotice error={error} />
          <div className="profile-actions">
            {saved && (
              <p className="account-saved" role="status">
                <Check size={16} /> {t("Your profile is saved.")}
              </p>
            )}
            <SubmitButton busy={busy} disabled={reading}>
              {t("Save profile")}
            </SubmitButton>
          </div>
        </form>
        <AccountSecurity user={user} />
      </div>
      <DeleteAccount user={user} />
    </>
  );
}
