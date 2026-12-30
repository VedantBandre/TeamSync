import { Avatar } from "./Avatar";
import { useLayoutEffect, useRef } from "react";
import {
  Archive,
  FolderKanban,
  Layers3,
  LogOut,
  PanelsTopLeft,
  Plus,
  RefreshCw,
  Users,
} from "lucide-react";
import { workspaceLink, type WorkspaceRoute } from "../lib/navigation";
import type { Organization, Project, User } from "../lib/types";
import { Select } from "./Select";
import { Preferences } from "./Preferences";
import { useLanguage } from "../i18n";

const destinations = [
  { tab: "board", label: "Project board", icon: PanelsTopLeft },
  { tab: "members", label: "Team members", icon: Users },
  { tab: "archived", label: "Archived projects", icon: Archive },
] as const;

export function WorkspaceNavigation({
  user,
  organizations,
  organization,
  current,
  loading,
  canCreateTeam,
  canRefresh,
  signingOut,
  onTeamChange,
  onCreateTeam,
  onTabChange,
  onRefresh,
  onLogout,
}: {
  user: User;
  organizations: Organization[];
  organization?: Organization;
  current?: WorkspaceRoute["tab"];
  loading: boolean;
  canCreateTeam: boolean;
  canRefresh: boolean;
  signingOut: boolean;
  onTeamChange: (id: number) => void;
  onCreateTeam: () => void;
  onTabChange: (tab: WorkspaceRoute["tab"]) => void;
  onRefresh: () => void;
  onLogout: () => void;
}) {
  const { t } = useLanguage();
  const name = user.display_name || user.nickname || user.username;
  return (
    <>
      <header className="topbar">
        <a className="brand" href="/" aria-label="TeamSync">
          <Layers3 size={28} /> <span className="brand-name">TeamSync</span>
        </a>
        <div className="team-switcher">
          {organizations.length > 0 && (
            <>
              <label className="sr-only" htmlFor="team-select">
                {t("WORKSPACE")}
              </label>
              <Select
                id="team-select"
                value={organization?.id ?? ""}
                onChange={(event) => onTeamChange(Number(event.target.value))}
              >
                {!organization && (
                  <option value="" disabled>
                    {t("Choose a team")}
                  </option>
                )}
                {organizations.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name}
                  </option>
                ))}
              </Select>
            </>
          )}
          <button
            className={organizations.length ? "icon-button" : "button new-team"}
            aria-label={t("Create a team")}
            title={t("Create a team")}
            onClick={onCreateTeam}
            disabled={!canCreateTeam}
          >
            <Plus size={19} />
            {!organizations.length && <span>{t("New team")}</span>}
          </button>
        </div>
        <div className="topbar-tools">
          <button
            className="icon-button"
            aria-label={t("Refresh workspace")}
            title={t("Refresh workspace")}
            disabled={!canRefresh}
            onClick={onRefresh}
          >
            <RefreshCw size={17} className={loading ? "spin" : ""} />
          </button>
          <Preferences />
        </div>
        {user.is_demo ? (
          <section className="demo-banner" aria-label={t("Demo workspace")}>
            <div>
              <strong>{t("Demo workspace")}</strong>
              <p>{t("Fictional data. Your changes are temporary.")}</p>
            </div>
            <button
              className="button"
              disabled={signingOut}
              onClick={onLogout}
              aria-label={t("Exit demo")}
              title={t("Exit demo")}
            >
              <LogOut size={16} />
              <span>{t("Exit demo")}</span>
            </button>
          </section>
        ) : (
          <div className="profile">
            <button
              className="profile-link"
              onClick={() => onTabChange("account")}
              aria-label={t("My Account")}
              aria-current={current === "account" ? "page" : undefined}
              title={t("My Account")}
            >
              <Avatar name={name} photo={user.avatar} />
              <span className="profile-copy">
                <strong>{name}</strong>
                <span>
                  {user.status || user.status_emoji
                    ? [user.status_emoji, user.status].filter(Boolean).join(" ")
                    : t("Member ID: {id}", { id: user.id })}
                </span>
              </span>
            </button>
            <button
              className="icon-button"
              onClick={onLogout}
              aria-label={t("Sign out")}
              title={t("Sign out")}
              disabled={signingOut}
            >
              <LogOut size={18} />
            </button>
          </div>
        )}
      </header>
      <nav className="workspace-nav" aria-label={t("Workspace navigation")}>
        <div className="workspace-nav-items">
          {destinations.map(({ tab, label, icon: Icon }) => (
            <button
              key={tab}
              className="nav-item"
              aria-current={current === tab ? "page" : undefined}
              onClick={() => onTabChange(tab)}
              disabled={!organization && tab !== "board"}
            >
              <Icon size={21} />
              {t(label)}
            </button>
          ))}
        </div>
      </nav>
    </>
  );
}

export function ProjectNavigation({
  projects,
  selectedId,
  onSelect,
  onCreate,
  loading,
}: {
  projects: Project[];
  selectedId?: number;
  onSelect: (id: number) => void;
  onCreate?: () => void;
  loading: boolean;
}) {
  const { t } = useLanguage();
  const links = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const active = links.current?.querySelector("[aria-current]");
    active?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [selectedId]);
  return (
    <nav className="project-nav" aria-label={t("Projects")}>
      <span className="projects-label">
        <FolderKanban size={17} />
        {t("Projects")}
      </span>
      <div className="project-links" ref={links}>
        {projects.map((item) => (
          <a
            key={item.id}
            className="project-link"
            href={workspaceLink(item.organization, item.id)}
            aria-current={item.id === selectedId ? "page" : undefined}
            title={item.name}
            onClick={(event) => {
              if (
                event.button === 0 &&
                !event.metaKey &&
                !event.ctrlKey &&
                !event.shiftKey &&
                !event.altKey
              ) {
                event.preventDefault();
                onSelect(item.id);
              }
            }}
          >
            <span className="project-dot" />
            <span>{item.name}</span>
          </a>
        ))}
      </div>
      {onCreate && (
        <button
          className="icon-button"
          aria-label={t("Create project")}
          title={t("Create project")}
          disabled={loading}
          onClick={onCreate}
        >
          <Plus size={18} />
        </button>
      )}
    </nav>
  );
}
