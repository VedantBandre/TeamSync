import { useLanguage } from "../i18n";
import { Avatar } from "./Avatar";
import { Account } from "./Account";
import { WorkspaceNavigation, ProjectNavigation } from "./WorkspaceNavigation";
import { Select } from "./Select";
import { useEffect, useRef, useState } from "react";
import { ArchiveProjectDialog } from "./ArchiveProjectDialog";
import { InvitationManager } from "./Invitations";
import { TaskDiscussion } from "./TaskDiscussion";
import type { DueFilter } from "../lib/taskFilters";
import { useTaskPage } from "../lib/taskPage";
import { useAutoRefresh } from "../lib/autoRefresh";
import { memberName, priorities } from "../lib/types";
import {
  ArrowRight,
  Archive,
  ArchiveRestore,
  Folder,
  FolderPlus,
  Layers3,
  Link,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { loadWorkspace, save } from "../lib/api";
import {
  navigateWorkspace,
  resolveWorkspaceRoute,
  useWorkspaceLocation,
  workspaceLink,
} from "../lib/navigation";
import type {
  Membership,
  Task,
  TaskStatus,
  Project,
  User,
  WorkspaceData,
} from "../lib/types";
import { EditorDialog, type Editor } from "./Editors";
import { ErrorNotice } from "./Form";
import { TaskBoard } from "./TaskBoard";

const emptyData: WorkspaceData = {
  organizations: [],
  memberships: [],
  projects: [],
  tasks: [],
};

export function Workspace({
  user,
  onLogout,
  onUserChanged,
  signingOut,
}: {
  user: User;
  onUserChanged: (user: User) => void;
  onLogout: () => void;
  signingOut: boolean;
}) {
  const { t, locale, translateMessage } = useLanguage();
  const metadataSequence = useRef(0);
  const [boardRevision, setBoardRevision] = useState(0);
  const [syncError, setSyncError] = useState(false);
  const [data, setData] = useState<WorkspaceData>(emptyData);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const location = useWorkspaceLocation();
  const [shareFeedback, setShareFeedback] = useState<{
    projectId: number;
    copied: boolean;
  } | null>(null);
  const [query, setQuery] = useState("");
  const [assignee, setAssignee] = useState("all");
  const [due, setDue] = useState<DueFilter>("all");
  const [priority, setPriority] = useState("all");
  const [archiveAction, setArchiveAction] = useState<{
    project: Project;
    restore: boolean;
  } | null>(null);
  const [discussion, setDiscussion] = useState<Task | null>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [pending, setPending] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    const sequence = ++metadataSequence.current;
    loadWorkspace()
      .then((result) => {
        if (active && sequence === metadataSequence.current) {
          setData(result);
          setLoaded(true);
        }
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
  }, []);
  const {
    organization,
    project,
    tab: requestedTab,
    unavailable,
    canonical,
  } = resolveWorkspaceRoute(location, data);
  const demoAccountRoute = user.is_demo && requestedTab === "account";
  const tab = demoAccountRoute ? "board" : requestedTab;
  const projects = data.projects.filter(
    (item) => item.organization === organization?.id && !item.archived_at,
  );
  const archivedProjects = data.projects.filter(
    (item) => item.organization === organization?.id && item.archived_at,
  );
  useEffect(() => {
    // A click can change the URL before the previous render's effect runs.
    if (
      !loaded ||
      window.location.pathname + window.location.search !== location
    )
      return;
    if (demoAccountRoute)
      navigateWorkspace(workspaceLink(organization?.id, project?.id), true);
    else if (!unavailable) navigateWorkspace(canonical, true);
  }, [
    loaded,
    location,
    unavailable,
    canonical,
    demoAccountRoute,
    organization?.id,
    project?.id,
  ]);
  useEffect(() => {
    const team = organization?.name || t("Your team");
    const pageTitle = unavailable
      ? t("Workspace unavailable")
      : tab === "account"
        ? t("My Account")
        : tab === "members" || tab === "archived"
          ? [team, t(tab === "members" ? "Members" : "Archived projects")].join(
              " · ",
            )
          : project?.name || organization?.name || t("Your workspace");
    document.title = pageTitle + " · TeamSync";
  }, [unavailable, tab, organization?.name, project?.name, t]);
  useEffect(() => {
    const reset = () => {
      setEditor(null);
      setDiscussion(null);
      setArchiveAction(null);
      setQuery("");
      setAssignee("all");
      setDue("all");
      setPriority("all");
      setShareFeedback(null);
    };
    window.addEventListener("popstate", reset);
    window.addEventListener("teamsync:navigation", reset);
    return () => {
      window.removeEventListener("popstate", reset);
      window.removeEventListener("teamsync:navigation", reset);
    };
  }, []);
  const members = data.memberships.filter(
    (item) => item.organization === organization?.id,
  );
  const isAdmin = members.some(
    (item) => item.user === user.id && item.role === "ADMIN",
  );
  const board = useTaskPage(
    project?.id,
    {
      query,
      assignee,
      due,
      priority,
    },
    boardRevision,
    !!user.is_demo || pending !== null || !!editor || !!archiveAction,
  );
  const visibleTasks = board.page.results;
  const counts = board.summary.all;
  useAutoRefresh(async () => {
    if (loading || pending !== null || editor || archiveAction) return;
    const sequence = ++metadataSequence.current;
    try {
      const result = await loadWorkspace();
      if (sequence !== metadataSequence.current) return;
      setData((current) =>
        JSON.stringify(current) === JSON.stringify(result) ? current : result,
      );
      setSyncError(false);
    } catch (failure) {
      if (sequence === metadataSequence.current) setSyncError(true);
      throw failure;
    }
  }, loaded && !user.is_demo);
  const filtersActive =
    !!query || assignee !== "all" || due !== "all" || priority !== "all";
  function clearFilters() {
    setQuery("");
    setAssignee("all");
    setDue("all");
    setPriority("all");
  }
  const completed = counts.DONE;
  const progress = counts.total
    ? Math.round((completed / counts.total) * 100)
    : 0;

  async function reload(resource?: string, id?: number, deleted = false) {
    setLoading(true);
    setError(null);
    const sequence = ++metadataSequence.current;
    try {
      const result = await loadWorkspace();
      if (sequence !== metadataSequence.current) return;
      setData(result);
      setBoardRevision((value) => value + 1);
      setSyncError(false);
      setLoaded(true);
      // A completed mutation must not redirect someone who navigated while it saved.
      if (window.location.pathname + window.location.search === location) {
        if (
          deleted &&
          !unavailable &&
          (resource === "organizations" || resource === "memberships") &&
          organization &&
          !result.organizations.some((team) => team.id === organization.id)
        ) {
          navigateWorkspace("/", true);
        } else if (deleted && resource === "projects" && id === project?.id) {
          const next = result.projects.find(
            (item) =>
              item.organization === organization?.id && !item.archived_at,
          );
          navigateWorkspace(workspaceLink(organization?.id, next?.id), true);
        } else if (!deleted && resource === "organizations" && id) {
          navigateWorkspace(workspaceLink(id));
        } else if (!deleted && resource === "projects" && id) {
          const created = result.projects.find((item) => item.id === id);
          if (created)
            navigateWorkspace(workspaceLink(created.organization, created.id));
        }
      }
    } catch (failure) {
      setError(failure);
    } finally {
      setLoading(false);
    }
  }
  async function updateStatus(task: Task, status: TaskStatus) {
    setPending(task.id);
    setError(null);
    try {
      await save<Task>(`/tasks/${task.id}/`, { status }, "PATCH");
      setBoardRevision((value) => value + 1);
    } catch (failure) {
      setError(failure);
    } finally {
      setPending(null);
    }
  }
  async function updateRole(member: Membership, role: string) {
    setPending(member.id);
    setError(null);
    try {
      await save(`/memberships/${member.id}/`, { role }, "PATCH");
      await reload();
    } catch (failure) {
      setError(failure);
    } finally {
      setPending(null);
    }
  }
  function selectTeam(value: number) {
    const first = data.projects.find(
      (item) => item.organization === value && !item.archived_at,
    );
    navigateWorkspace(workspaceLink(value, first?.id));
  }
  function selectProject(value: number) {
    navigateWorkspace(workspaceLink(organization?.id, value));
  }
  function selectTab(value: "board" | "members" | "archived" | "account") {
    navigateWorkspace(workspaceLink(organization?.id, project?.id, value));
  }
  const projectLink = project
    ? new URL(
        workspaceLink(project.organization, project.id),
        window.location.origin,
      ).href
    : "";
  async function copyProjectLink() {
    if (!project) return;
    try {
      await navigator.clipboard.writeText(projectLink);
      setShareFeedback({ projectId: project.id, copied: true });
    } catch {
      setShareFeedback({ projectId: project.id, copied: false });
    }
  }
  const openTask = (status: TaskStatus = "TODO") =>
    setEditor({ kind: "task", status });
  const archiveLabel = t(
    project?.archived_at ? "Restore project" : "Archive project",
  );

  return (
    <div className="app-shell">
      <WorkspaceNavigation
        user={user}
        organizations={data.organizations}
        organization={organization}
        current={unavailable ? undefined : tab}
        loading={loading}
        canCreateTeam={loaded && !loading && !unavailable}
        canRefresh={!loading && pending === null}
        signingOut={signingOut}
        onTeamChange={selectTeam}
        onCreateTeam={() => setEditor({ kind: "organization" })}
        onTabChange={selectTab}
        onRefresh={() => void reload()}
        onLogout={onLogout}
      />
      <div className="main-area">
        {organization &&
          tab !== "account" &&
          (projects.length > 0 || (isAdmin && tab !== "board")) && (
            <ProjectNavigation
              projects={projects}
              selectedId={tab === "board" ? project?.id : undefined}
              onSelect={selectProject}
              onCreate={
                isAdmin ? () => setEditor({ kind: "project" }) : undefined
              }
              loading={loading}
            />
          )}
        <main className="workspace-main">
          <div className="workspace-error">
            <ErrorNotice error={error} />
            {syncError && (
              <p className="sync-notice" role="status">
                {t(
                  "Connection interrupted. Updates will resume automatically.",
                )}
              </p>
            )}
          </div>
          {loading && !loaded ? (
            <div className="large-empty" role="status">
              <LoaderCircle size={28} className="spin" />
              <h1>{t("Opening your workspace…")}</h1>
            </div>
          ) : !loaded ? (
            <div className="large-empty">
              <span className="empty-illustration">
                <RefreshCw size={32} />
              </span>
              <h1>{t("Couldn’t load your workspace.")}</h1>
              <p>
                {t(
                  "Your work is still there. Check your connection and try again.",
                )}
              </p>
              <button className="button primary" onClick={() => void reload()}>
                {t("Try again")}
              </button>
            </div>
          ) : tab === "account" && !unavailable ? (
            <Account
              user={user}
              onSaved={(saved) => {
                onUserChanged(saved);
                setData((current) => ({
                  ...current,
                  memberships: current.memberships.map((member) =>
                    member.user === saved.id
                      ? { ...member, profile: saved }
                      : member,
                  ),
                }));
              }}
            />
          ) : unavailable ? (
            <div className="large-empty">
              <span className="empty-illustration">
                <Folder size={34} />
              </span>
              <h1>{t("This workspace isn’t available.")}</h1>
              <p>
                {t(
                  "The link may be incorrect, the project may have been deleted, or this account may not have access. Ask a team admin to check your membership.",
                )}
              </p>
              <button
                className="button primary"
                onClick={() => navigateWorkspace("/")}
              >
                {t("Back to workspace")}
              </button>
            </div>
          ) : !organization ? (
            <div className="large-empty onboarding">
              <span className="empty-illustration">
                <Layers3 size={36} />
              </span>

              <h1>
                {t("Your next great project")}
                <br />
                {t("starts with your team.")}
              </h1>
              {user.is_demo ? (
                <p>
                  {t("Create a team to keep exploring projects and tasks.")}
                </p>
              ) : (
                <p>
                  {t(
                    "Create a workspace to organize projects and bring your teammates together. Joining an existing team? Share your member ID",
                  )}{" "}
                  <strong>{user.id}</strong> {t("with its admin.")}
                </p>
              )}
              <button
                className="button primary"
                onClick={() => setEditor({ kind: "organization" })}
              >
                <Plus size={17} />
                {t("Create your first team")}
                <ArrowRight size={17} />
              </button>
              {Boolean(error) && (
                <button className="text-button" onClick={() => void reload()}>
                  {t("Try loading again")}
                </button>
              )}
            </div>
          ) : tab === "members" ? (
            <>
              <section className="page-header">
                <div>
                  <p className="eyebrow">{t("Team members")}</p>
                  <h1>
                    {t("Meet your team")}
                    <span className="heading-dot">.</span>
                  </h1>
                  <p className="muted">
                    {t("People with access to {team}.", {
                      team: organization.name,
                    })}
                  </p>
                </div>
                {isAdmin && !user.is_demo && (
                  <button
                    className="button primary"
                    onClick={() => setEditor({ kind: "member" })}
                    disabled={loading || pending !== null}
                  >
                    <Plus size={17} />
                    {t("Add member")}
                  </button>
                )}
              </section>
              <section className="panel members-panel">
                <div className="panel-heading">
                  <h2>{organization.name}</h2>
                  <span className="pill">
                    {members.length}{" "}
                    {t(members.length === 1 ? "person" : "people")}
                  </span>
                  {isAdmin && (
                    <div className="team-actions">
                      <button
                        className="icon-button"
                        aria-label={t("Rename team")}
                        title={t("Rename team")}
                        disabled={pending !== null || loading}
                        onClick={() =>
                          setEditor({
                            kind: "organization",
                            item: organization,
                          })
                        }
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        className="icon-button destructive"
                        aria-label={t("Delete team")}
                        title={t("Delete team")}
                        disabled={pending !== null || loading}
                        onClick={() =>
                          setEditor({
                            kind: "delete",
                            resource: "organizations",
                            id: organization.id,
                            name: organization.name,
                          })
                        }
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </div>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>{t("Member")}</th>
                        <th>{t("Member ID")}</th>
                        <th>{t("Role")}</th>
                        {isAdmin && (
                          <th>
                            <span className="sr-only">{t("Actions")}</span>
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {members.map((member) => (
                        <tr key={member.id}>
                          <td>
                            <div className="member-name">
                              <Avatar
                                name={memberName(member)}
                                photo={member.profile?.avatar}
                              />
                              <div>
                                <strong>{memberName(member)}</strong>
                                {(member.profile?.status ||
                                  member.profile?.status_emoji) && (
                                  <p className="member-status">
                                    {member.profile.status_emoji}{" "}
                                    {member.profile.status}
                                  </p>
                                )}
                              </div>
                              {member.user === user.id && (
                                <span className="pill">{t("You")}</span>
                              )}
                            </div>
                          </td>
                          <td className="muted">{member.user}</td>
                          <td>
                            {isAdmin ? (
                              <>
                                <label
                                  htmlFor={`role-${member.id}`}
                                  className="sr-only"
                                >
                                  {t("Role of {name}", {
                                    name: memberName(member),
                                  })}
                                </label>
                                <Select
                                  id={`role-${member.id}`}
                                  value={member.role}
                                  disabled={pending !== null || loading}
                                  onChange={(event) =>
                                    void updateRole(member, event.target.value)
                                  }
                                >
                                  <option value="MEMBER">{t("Member")}</option>
                                  <option value="ADMIN">{t("Admin")}</option>
                                </Select>
                              </>
                            ) : (
                              <span className="role-label">
                                {t(
                                  member.role === "ADMIN" ? "Admin" : "Member",
                                )}
                              </span>
                            )}
                          </td>
                          {isAdmin && (
                            <td>
                              <button
                                className="icon-button destructive"
                                title={t("Remove member")}
                                disabled={pending !== null || loading}
                                aria-label={t("Remove {name}", {
                                  name: memberName(member),
                                })}
                                onClick={() =>
                                  setEditor({
                                    kind: "delete",
                                    resource: "memberships",
                                    id: member.id,
                                    name: memberName(member),
                                  })
                                }
                              >
                                <Trash2 size={16} />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
              {isAdmin && !user.is_demo && (
                <InvitationManager
                  key={organization.id}
                  organization={organization}
                />
              )}
              <p className="form-hint members-hint">
                {t(
                  "Admins manage the team and its projects. Members can create, assign, and update tasks.",
                )}
              </p>
            </>
          ) : tab === "archived" ? (
            <>
              <section className="page-header">
                <div>
                  <p className="eyebrow">{organization.name}</p>
                  <h1>{t("Archived projects")}.</h1>
                  <p className="muted">
                    {t("View past projects, tasks and conversations.")}
                  </p>
                </div>
              </section>
              <section
                className="panel archived-projects"
                aria-label={t("Archived project list")}
              >
                {archivedProjects.length === 0 ? (
                  <p className="archive-empty">
                    {t("No archived projects in this team yet.")}
                  </p>
                ) : (
                  archivedProjects.map((item) => (
                    <article key={item.id} className="archived-project-card">
                      <div>
                        <h2>
                          <a
                            href={workspaceLink(item.organization, item.id)}
                            onClick={(event) => {
                              if (
                                event.button === 0 &&
                                !event.metaKey &&
                                !event.ctrlKey &&
                                !event.shiftKey &&
                                !event.altKey
                              ) {
                                event.preventDefault();
                                selectProject(item.id);
                              }
                            }}
                          >
                            {item.name}
                          </a>
                        </h2>
                        {item.description && <p>{item.description}</p>}
                        <span>
                          {t("Archived")}{" "}
                          <time dateTime={item.archived_at!}>
                            {new Date(item.archived_at!).toLocaleDateString(
                              locale,
                            )}
                          </time>
                        </span>
                      </div>
                      <div className="heading-actions">
                        <button
                          className="button secondary"
                          onClick={() => selectProject(item.id)}
                        >
                          {t("View project")}
                        </button>
                        {isAdmin && (
                          <button
                            className="button secondary"
                            aria-label={t("Restore {name}", {
                              name: item.name,
                            })}
                            onClick={() =>
                              setArchiveAction({ project: item, restore: true })
                            }
                          >
                            <ArchiveRestore size={16} />
                            {t("Restore")}
                          </button>
                        )}
                      </div>
                    </article>
                  ))
                )}
              </section>
            </>
          ) : !project ? (
            <div className="large-empty onboarding">
              <span className="empty-illustration">
                <FolderPlus size={36} />
              </span>

              <h1>
                {t("A team in place.")}
                <br />
                {t("Now, a project.")}
              </h1>
              <p>
                {isAdmin
                  ? t(
                      "Give your first project a name, then break the work into manageable next steps.",
                    )
                  : t(
                      "Your team is ready. Ask an admin to create your first project.",
                    )}
              </p>
              {isAdmin && (
                <button
                  className="button primary"
                  onClick={() => setEditor({ kind: "project" })}
                >
                  <Plus size={17} />
                  {t("Create your first project")}
                </button>
              )}
            </div>
          ) : (
            <>
              <section className="page-header project-header">
                <div>
                  <p className="eyebrow">
                    {t(
                      project.archived_at
                        ? "Archived project"
                        : "Project board",
                    )}
                  </p>
                  <h1>
                    {project.name}
                    <span className="heading-dot">.</span>
                  </h1>
                  {project.description && (
                    <p className="muted project-description">
                      {project.description}
                    </p>
                  )}
                </div>
                <div className="heading-actions">
                  {!user.is_demo && (
                    <button
                      className="icon-button"
                      aria-label={t("Copy project link")}
                      title={t("Copy project link")}
                      onClick={() => void copyProjectLink()}
                    >
                      <Link size={16} />
                    </button>
                  )}
                  {isAdmin && (
                    <>
                      {!project.archived_at && (
                        <button
                          className="icon-button"
                          aria-label={t("Edit project")}
                          title={t("Edit project")}
                          onClick={() =>
                            setEditor({ kind: "project", item: project })
                          }
                          disabled={pending !== null || loading}
                        >
                          <Pencil size={18} />
                        </button>
                      )}
                      <button
                        className="icon-button destructive"
                        aria-label={t("Delete project")}
                        title={t("Delete project")}
                        onClick={() =>
                          setEditor({
                            kind: "delete",
                            resource: "projects",
                            id: project.id,
                            name: project.name,
                          })
                        }
                        disabled={pending !== null || loading}
                      >
                        <Trash2 size={18} />
                      </button>
                    </>
                  )}
                  {isAdmin && (
                    <button
                      className="button secondary archive-action"
                      aria-label={archiveLabel}
                      title={archiveLabel}
                      onClick={() =>
                        setArchiveAction({
                          project,
                          restore: !!project.archived_at,
                        })
                      }
                      disabled={loading || pending !== null}
                    >
                      {project.archived_at ? (
                        <ArchiveRestore size={16} />
                      ) : (
                        <Archive size={16} />
                      )}
                      <span>{archiveLabel}</span>
                    </button>
                  )}
                  {!project.archived_at && (
                    <button
                      className="button primary"
                      onClick={() => openTask()}
                      disabled={loading || pending !== null}
                    >
                      <Plus size={18} />
                      {t("New task")}
                    </button>
                  )}
                </div>
              </section>
              {project.archived_at && (
                <p className="archive-banner" role="status">
                  <Archive size={18} />
                  {t("This project is archived and read-only.")}{" "}
                  {isAdmin
                    ? t("Restore it to continue working.")
                    : t("Ask a team admin to restore it.")}
                </p>
              )}
              {shareFeedback?.projectId === project.id && (
                <div className="share-feedback" role="status">
                  {shareFeedback.copied ? (
                    t("Project link copied. Teammates with access can open it.")
                  ) : (
                    <>
                      <label htmlFor="project-link">
                        {t("Copy this project link:")}
                      </label>
                      <input
                        id="project-link"
                        value={projectLink}
                        readOnly
                        onFocus={(event) => event.currentTarget.select()}
                      />
                    </>
                  )}
                </div>
              )}
              <section
                className="panel project-summary"
                aria-label={t("Project summary")}
                aria-busy={board.loading}
              >
                <div>
                  <span>{t("Total tasks")}</span>
                  <strong>{counts.total}</strong>
                </div>
                <div>
                  <span>{t("To do")}</span>
                  <strong>{counts.TODO}</strong>
                </div>
                <div>
                  <span>{t("In progress")}</span>
                  <strong>{counts.IN_PROGRESS}</strong>
                </div>
                <div className="summary-progress">
                  <span>{t("Done")}</span>
                  <div>
                    <strong>{completed}</strong>
                    <progress
                      value={completed}
                      max={counts.total || 1}
                      aria-label={t("Completed tasks")}
                    />
                    <b>{progress}%</b>
                  </div>
                </div>
              </section>
              <div
                className="board-filters"
                role="group"
                aria-label={t("Task filters")}
              >
                <div className="search-field">
                  <Search size={16} />
                  <input
                    type="search"
                    aria-label={t("Search tasks")}
                    placeholder={t("Search tasks…")}
                    maxLength={200}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </div>

                <Select
                  aria-label={t("Filter by assignee")}
                  value={assignee}
                  onChange={(event) => setAssignee(event.target.value)}
                >
                  <option value="all">{t("All assignees")}</option>
                  <option value="unassigned">{t("Unassigned")}</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.user}>
                      {memberName(member)}
                    </option>
                  ))}
                </Select>
                <Select
                  aria-label={t("Filter by due date")}
                  value={due}
                  onChange={(event) => setDue(event.target.value as DueFilter)}
                >
                  <option value="all">{t("All deadlines")}</option>
                  <option value="overdue">{t("Overdue")}</option>
                  <option value="today">{t("Due today")}</option>
                  <option value="week">{t("Next 7 days")}</option>
                  <option value="none">{t("No due date")}</option>
                </Select>
                <Select
                  aria-label={t("Filter by priority")}
                  value={priority}
                  onChange={(event) => setPriority(event.target.value)}
                >
                  <option value="all">{t("All priorities")}</option>
                  {priorities.map((choice) => (
                    <option key={choice.value} value={choice.value}>
                      {t(choice.label)}
                    </option>
                  ))}
                </Select>
                <label className="mine-filter">
                  <input
                    type="checkbox"
                    checked={assignee === String(user.id)}
                    onChange={(event) =>
                      setAssignee(
                        event.target.checked ? String(user.id) : "all",
                      )
                    }
                  />
                  {t("Assigned to me")}
                </label>
              </div>
              {filtersActive && (
                <p className="filter-empty" role="status">
                  {board.loading
                    ? t("Applying filters…")
                    : board.error && !board.page.count
                      ? t("Filters active.")
                      : board.page.count === 0
                        ? t("No tasks match your filters.")
                        : t(
                            counts.total === 1
                              ? "Showing {count} of {total} task."
                              : "Showing {count} of {total} tasks.",
                            { count: board.page.count, total: counts.total },
                          )}{" "}
                  <button className="text-button" onClick={clearFilters}>
                    {t("Clear filters")}
                  </button>
                </p>
              )}
              <ErrorNotice error={board.error} />
              {!!board.error && (
                <button className="text-button" onClick={board.retry}>
                  {t("Try loading tasks again")}
                </button>
              )}
              {board.notice && (
                <p className="sync-notice" role="status">
                  {translateMessage(board.notice)}{" "}
                  <button className="text-button" onClick={board.dismissNotice}>
                    {t("Dismiss")}
                  </button>
                </p>
              )}
              {board.loading && (
                <p className="form-hint" role="status">
                  {t("Loading tasks…")}
                </p>
              )}
              <TaskBoard
                tasks={visibleTasks}
                filtered={filtersActive}
                unavailable={
                  board.loading || (!!board.error && !board.page.count)
                }
                counts={board.summary.filtered}
                readOnly={!!project.archived_at}
                members={members}
                pending={pending ?? (loading ? -1 : null)}
                onDiscuss={setDiscussion}
                onEdit={(task) => setEditor({ kind: "task", item: task })}
                onDelete={(task) =>
                  setEditor({
                    kind: "delete",
                    resource: "tasks",
                    id: task.id,
                    name: task.title,
                  })
                }
                onStatus={(task, status) => void updateStatus(task, status)}
                onCreate={openTask}
              />
              {board.page.count > 50 && (
                <nav className="task-pagination" aria-label={t("Task pages")}>
                  <button
                    className="button secondary"
                    disabled={
                      !board.page.previous || board.loading || pending !== null
                    }
                    onClick={() => board.selectPage(board.pageNumber - 1)}
                  >
                    {t("Previous tasks")}
                  </button>
                  <span>
                    {t("Page {page} of {pages} · {count} matching tasks", {
                      page: board.pageNumber,
                      pages: Math.ceil(board.page.count / 50),
                      count: board.page.count,
                    })}
                  </span>
                  <button
                    className="button secondary"
                    disabled={
                      !board.page.next || board.loading || pending !== null
                    }
                    onClick={() => board.selectPage(board.pageNumber + 1)}
                  >
                    {t("Next tasks")}
                  </button>
                </nav>
              )}
              <footer className="board-footer">
                <span>
                  <span className="mini-dot" />
                  {pending !== null
                    ? t("Saving your changes…")
                    : loading
                      ? t("Refreshing your workspace…")
                      : syncError || board.error
                        ? t(
                            "Reconnecting… your last loaded work is still here.",
                          )
                        : user.is_demo
                          ? t("Demo workspace")
                          : t("Shared with your team · updates automatically")}
                </span>
                <span>
                  {members.length}{" "}
                  {t(members.length === 1 ? "member" : "members")} ·{" "}
                  {t(isAdmin ? "Admin workspace" : "Member workspace")}
                </span>
              </footer>
            </>
          )}
        </main>
      </div>
      {archiveAction && (
        <ArchiveProjectDialog
          key={`${archiveAction.project.id}:${archiveAction.restore}`}
          project={archiveAction.project}
          restore={archiveAction.restore}
          onClose={() =>
            setArchiveAction((current) =>
              current === archiveAction ? null : current,
            )
          }
          onSaved={(saved) => {
            setData((current) => ({
              ...current,
              projects: current.projects.map((item) =>
                item.id === saved.id ? saved : item,
              ),
            }));
          }}
        />
      )}
      {discussion && !unavailable && (
        <TaskDiscussion
          key={discussion.id}
          task={discussion}
          readOnly={!!project?.archived_at}
          user={user}
          onClose={() => setDiscussion(null)}
        />
      )}
      {editor && !unavailable && (
        <EditorDialog
          key={JSON.stringify(editor)}
          editor={editor}
          organization={organization}
          project={project}
          members={members}
          onClose={() =>
            setEditor((current) => (current === editor ? null : current))
          }
          onSaved={reload}
        />
      )}
    </div>
  );
}
