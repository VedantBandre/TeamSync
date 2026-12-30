import { RefreshCw, Send } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLanguage } from "../i18n";
import { useAutoRefresh } from "../lib/autoRefresh";
import { request, save } from "../lib/api";
import type { Page, Task, TaskActivity, TaskComment, User } from "../lib/types";
import { priorities, statuses } from "../lib/types";
import { Dialog } from "./Dialog";
import { ErrorNotice, SubmitButton } from "./Form";

const events = {
  CREATED: "created the task",
  UPDATED: "updated the task",
  COMMENT_ADDED: "added a comment",
  COMMENT_EDITED: "edited a comment",
  COMMENT_DELETED: "deleted a comment",
} as const;
type Notice =
  | ""
  | "Discussion updated."
  | "Comment added."
  | "Comment updated."
  | "Comment deleted.";

function Timestamp({ value }: { value: string }) {
  const { locale } = useLanguage();
  return <time dateTime={value}>{new Date(value).toLocaleString(locale)}</time>;
}
function nextPage(next: string) {
  return new URL(next, window.location.origin).searchParams.get("page") || "1";
}
function appendPage<T extends { id: number }>(
  previous: Page<T> | null,
  page: Page<T>,
): Page<T> {
  const items = new Map(previous?.results.map((item) => [item.id, item]));
  page.results.forEach((item) => items.set(item.id, item));
  return { ...page, results: [...items.values()] };
}

export function TaskDiscussion({
  task,
  readOnly = false,
  user,
  onClose,
}: {
  task: Task;
  readOnly?: boolean;
  user: User;
  onClose: () => void;
}) {
  const { t, locale } = useLanguage();
  const labels: Record<string, string> = {
    title: t("Title"),
    status: t("Status"),
    priority: t("Priority"),
    assigned_to: t("Assignee"),
    due_date: t("Due date"),
  };
  function display(field: string, value: string | null) {
    if (value === null || value === "") return t("None");
    if (field === "status" || field === "priority") {
      const choices = field === "status" ? statuses : priorities;
      const choice = choices.find((item) => item.value === value);
      return choice ? t(choice.label) : value;
    }
    if (field === "due_date") return new Date(value).toLocaleString(locale);
    if (field === "assigned_to" && value === "Deleted member")
      return t("Deleted member");
    return value;
  }
  const sequence = useRef(0);
  const [comments, setComments] = useState<Page<TaskComment> | null>(null);
  const [activity, setActivity] = useState<Page<TaskActivity> | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [body, setBody] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [editBody, setEditBody] = useState("");
  const [deleting, setDeleting] = useState<number | null>(null);
  const [notice, setNotice] = useState<Notice>("");
  const base = `/tasks/${task.id}`;
  useEffect(() => {
    let active = true;
    const counter = sequence;
    const id = ++sequence.current;
    Promise.all([
      request<Page<TaskComment>>(`${base}/comments/`),
      request<Page<TaskActivity>>(`${base}/activity/`),
    ])
      .then(([rows, history]) => {
        if (active && id === sequence.current) {
          setComments(rows);
          setActivity(history);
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
      counter.current++;
    };
  }, [base]);

  async function refresh(silent = false) {
    const id = ++sequence.current;
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [rows, history] = await Promise.all([
        request<Page<TaskComment>>(`${base}/comments/`),
        request<Page<TaskActivity>>(`${base}/activity/`),
      ]);
      if (id !== sequence.current) return;
      if (
        silent &&
        (JSON.stringify(rows.results) !== JSON.stringify(comments?.results) ||
          JSON.stringify(history.results) !== JSON.stringify(activity?.results))
      )
        setNotice("Discussion updated.");
      setComments(rows);
      setActivity(history);
    } catch (failure) {
      if (id === sequence.current) setError(failure);
      if (silent) throw failure;
    } finally {
      if (!silent) setLoading(false);
    }
  }
  useAutoRefresh(
    () => refresh(true),
    !user.is_demo &&
      !busy &&
      !loading &&
      editing === null &&
      deleting === null &&
      (comments?.results.length ?? 0) <= 20 &&
      (activity?.results.length ?? 0) <= 20,
  );
  async function loadMore(kind: "comments" | "activity", next: string) {
    sequence.current++;
    setLoading(true);
    setError(null);
    try {
      if (kind === "comments") {
        const page = await request<Page<TaskComment>>(
          `${base}/comments/?page=${encodeURIComponent(nextPage(next))}`,
        );
        setComments((current) => appendPage(current, page));
      } else {
        const page = await request<Page<TaskActivity>>(
          `${base}/activity/?page=${encodeURIComponent(nextPage(next))}`,
        );
        setActivity((current) => appendPage(current, page));
      }
    } catch (failure) {
      setError(failure);
    } finally {
      setLoading(false);
    }
  }
  async function mutate(action: "add" | "edit" | "delete", id?: number) {
    if (busy || loading || readOnly) return;
    sequence.current++;
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      if (action === "delete") {
        await request(`${base}/comments/${id}/`, { method: "DELETE" });
        setComments(
          (current) =>
            current && {
              ...current,
              count: current.count - 1,
              results: current.results.filter((comment) => comment.id !== id),
            },
        );
        setDeleting(null);
      } else {
        const comment = await save<TaskComment>(
          action === "add" ? `${base}/comments/` : `${base}/comments/${id}/`,
          { body: action === "add" ? body.trim() : editBody.trim() },
          action === "add" ? "POST" : "PATCH",
        );
        setComments(
          (current) =>
            current && {
              ...current,
              count: current.count + (action === "add" ? 1 : 0),
              results:
                action === "add"
                  ? [comment, ...current.results]
                  : current.results.map((item) =>
                      item.id === id ? comment : item,
                    ),
            },
        );
        if (action === "add") setBody("");
        else setEditing(null);
      }
      setNotice(
        action === "delete"
          ? "Comment deleted."
          : action === "edit"
            ? "Comment updated."
            : "Comment added.",
      );
      // Reset paged discussion after writes so deletions cannot skip an older comment.
      // A failed read must never suggest reposting a saved comment.
      try {
        const [rows, history] = await Promise.all([
          request<Page<TaskComment>>(`${base}/comments/`),
          request<Page<TaskActivity>>(`${base}/activity/`),
        ]);
        setComments(rows);
        setActivity(history);
      } catch {
        setComments((current) => current && { ...current, next: null });
        setError(
          new Error(
            "Your comment change was saved, but the discussion could not be refreshed. Use Refresh discussion to retry.",
          ),
        );
      }
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(false);
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void mutate("add");
  }
  return (
    <Dialog
      title={t("Discussion · {title}", { title: task.title })}
      onClose={onClose}
      busy={busy}
    >
      <div className="discussion">
        <div className="discussion-intro">
          <span className="task-id">TS-{task.id}</span>
          <button
            className="text-button"
            onClick={() => void refresh()}
            disabled={busy || loading}
          >
            <RefreshCw size={14} className={loading ? "spin" : ""} />
            {t("Refresh discussion")}
          </button>
        </div>
        {task.description && (
          <p className="task-description">{task.description}</p>
        )}
        {readOnly && (
          <p className="archive-banner">
            {t(
              "This project is archived. Comments and activity are read-only.",
            )}
          </p>
        )}
        <ErrorNotice error={error} />

        {notice && (
          <p className="discussion-notice" role="status">
            {t(notice)}
          </p>
        )}
        {loading && (
          <p className="discussion-notice" role="status">
            {t("Loading discussion…")}
          </p>
        )}
        <section aria-labelledby="comments-heading">
          <h3 id="comments-heading">
            {t("Comments")}
            {comments ? ` (${comments.count})` : ""}
          </h3>
          {comments && !readOnly && (
            <form onSubmit={submit} className="comment-form">
              <label htmlFor="comment-body">{t("Add a comment")}</label>
              <textarea
                id="comment-body"
                value={body}
                onChange={(event) => setBody(event.target.value)}
                maxLength={4000}
                required
                rows={3}
                disabled={busy}
                placeholder={t("Share an update or ask a question…")}
              />
              <SubmitButton busy={busy} disabled={loading || !body.trim()}>
                <Send size={15} /> {t("Post comment")}
              </SubmitButton>
            </form>
          )}
          {comments?.count === 0 && (
            <p className="discussion-empty">
              {readOnly
                ? t("No comments yet.")
                : t("No comments yet. Start the conversation.")}
            </p>
          )}
          <div className="comment-list">
            {comments?.results.map((comment) => (
              <article key={comment.id} className="comment">
                <div className="comment-heading">
                  <strong>
                    {comment.author === null &&
                    comment.author_name === "Deleted member"
                      ? t("Deleted member")
                      : comment.author_name}
                  </strong>
                  <Timestamp value={comment.created_at} />
                </div>
                {editing === comment.id && !readOnly ? (
                  <form
                    className="comment-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void mutate("edit", comment.id);
                    }}
                  >
                    <label htmlFor={`edit-comment-${comment.id}`}>
                      {t("Edit comment")}
                    </label>
                    <textarea
                      id={`edit-comment-${comment.id}`}
                      value={editBody}
                      onChange={(event) => setEditBody(event.target.value)}
                      maxLength={4000}
                      required
                      rows={3}
                      disabled={busy}
                    />
                    <div className="comment-actions">
                      <SubmitButton
                        busy={busy}
                        disabled={loading || !editBody.trim()}
                      >
                        {t("Save comment")}
                      </SubmitButton>
                      <button
                        type="button"
                        className="text-button"
                        disabled={busy}
                        onClick={() => setEditing(null)}
                      >
                        {t("Cancel edit")}
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="comment-body">{comment.body}</p>
                )}
                {comment.updated_at !== comment.created_at && (
                  <span className="comment-edited">
                    {t("Edited")} <Timestamp value={comment.updated_at} />
                  </span>
                )}
                {!readOnly &&
                  comment.author === user.id &&
                  editing !== comment.id && (
                    <div className="comment-actions">
                      {deleting === comment.id ? (
                        <>
                          <span>{t("Delete this comment?")}</span>
                          <button
                            className="text-button danger-text"
                            disabled={busy || loading}
                            onClick={() => void mutate("delete", comment.id)}
                          >
                            {t("Confirm delete")}
                          </button>
                          <button
                            className="text-button"
                            disabled={busy}
                            onClick={() => setDeleting(null)}
                          >
                            {t("Keep comment")}
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className="text-button"
                            disabled={busy || loading}
                            onClick={() => {
                              sequence.current++;
                              setEditing(comment.id);
                              setEditBody(comment.body);
                              setDeleting(null);
                            }}
                          >
                            {t("Edit comment")}
                          </button>
                          <button
                            className="text-button danger-text"
                            disabled={busy || loading}
                            onClick={() => {
                              sequence.current++;
                              setDeleting(comment.id);
                            }}
                          >
                            {t("Delete comment")}
                          </button>
                        </>
                      )}
                    </div>
                  )}
              </article>
            ))}
          </div>
          {comments?.next && (
            <button
              className="text-button"
              disabled={busy || loading}
              onClick={() => void loadMore("comments", comments.next!)}
            >
              {t("Load more comments")}
            </button>
          )}
        </section>
        <section
          aria-labelledby="activity-heading"
          className="activity-section"
        >
          <h3 id="activity-heading">{t("Activity")}</h3>
          {activity?.count === 0 && (
            <p className="discussion-empty">
              {t(
                "New changes will appear here. Earlier changes were not recorded.",
              )}
            </p>
          )}
          <ol className="activity-list">
            {activity?.results.map((event) => (
              <li key={event.id}>
                <p>
                  <strong>
                    {event.actor === null &&
                    event.actor_name === "Deleted member"
                      ? t("Deleted member")
                      : event.actor_name}
                  </strong>{" "}
                  {t(events[event.kind])}.
                </p>
                <Timestamp value={event.created_at} />
                {Object.entries(event.changes).map(([field, change]) => (
                  <p key={field} className="activity-change">
                    {field === "description"
                      ? t("Description changed")
                      : `${labels[field] || field}: ${display(field, change.from)} → ${display(field, change.to)}`}
                  </p>
                ))}
              </li>
            ))}
          </ol>
          {activity?.next && (
            <button
              className="text-button"
              disabled={busy || loading}
              onClick={() => void loadMore("activity", activity.next!)}
            >
              {t("Load more activity")}
            </button>
          )}
        </section>
      </div>
    </Dialog>
  );
}
