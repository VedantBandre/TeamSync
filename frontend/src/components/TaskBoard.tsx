import { Avatar } from "./Avatar";
import { Select } from "./Select";
import {
  CalendarDays,
  GripVertical,
  MessageSquare,
  CircleDot,
  CircleCheck,
  CircleDashed,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { useLanguage } from "../i18n";
import type { Membership, Task, TaskStatus, TaskCounts } from "../lib/types";
import { memberName, statuses } from "../lib/types";

const priorityLabels = {
  LOW: "Low priority",
  MEDIUM: "Medium priority",
  HIGH: "High priority",
  URGENT: "Urgent priority",
} as const;

export function TaskBoard({
  tasks,
  counts,
  readOnly = false,
  filtered = false,
  unavailable = false,
  members,
  pending,
  onDiscuss,
  onEdit,
  onDelete,
  onStatus,
  onCreate,
}: {
  tasks: Task[];
  counts?: TaskCounts;
  readOnly?: boolean;
  filtered?: boolean;
  unavailable?: boolean;
  members: Membership[];
  pending: number | null;
  onDiscuss: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onStatus: (task: Task, status: TaskStatus) => void;
  onCreate: (status: TaskStatus) => void;
}) {
  const { t, locale } = useLanguage();
  const [dragged, setDragged] = useState<Task | null>(null);
  const [over, setOver] = useState<TaskStatus | null>(null);
  const icons = [CircleDashed, CircleDot, CircleCheck];
  return (
    <div className="board">
      {statuses.map((status, index) => {
        const items = tasks.filter((task) => task.status === status.value);
        const label = t(status.label);
        const Icon = icons[index];
        return (
          <section
            className={`board-column column-${status.value.toLowerCase()} ${over === status.value ? "drop-target" : ""}`}
            onDragOver={(event) => {
              if (!dragged || pending !== null || readOnly) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              setOver(status.value);
            }}
            onDragLeave={(event) => {
              if (
                !event.currentTarget.contains(
                  event.relatedTarget as Node | null,
                )
              )
                setOver(null);
            }}
            onDrop={(event) => {
              event.preventDefault();
              if (
                dragged &&
                !readOnly &&
                pending === null &&
                dragged.status !== status.value
              )
                onStatus(dragged, status.value);
              setDragged(null);
              setOver(null);
            }}
            key={status.value}
            aria-labelledby={`column-${status.value}`}
          >
            <div className="column-heading">
              <h2 id={`column-${status.value}`}>
                <Icon size={17} />
                {label}
                <span className="count">
                  {counts?.[status.value] ?? items.length}
                </span>
              </h2>
              {!readOnly && (
                <button
                  title={t("Create task in {status}", { status: label })}
                  className="icon-button"
                  aria-label={t("Create task from {status}", { status: label })}
                  onClick={() => onCreate(status.value)}
                  disabled={pending !== null}
                >
                  <Plus size={17} />
                </button>
              )}
            </div>
            <div className="column-cards">
              {items.map((task) => {
                const assignee = members.find(
                  (member) => member.user === task.assigned_to,
                );
                const assigneeName = assignee && memberName(assignee);
                const date = task.due_date ? new Date(task.due_date) : null;
                const overdue =
                  date && date.getTime() < Date.now() && task.status !== "DONE";
                return (
                  <article className="task-card" key={task.id}>
                    <div className="task-card-heading">
                      <span className="task-id">
                        {!readOnly && (
                          <span
                            className="task-drag-handle"
                            draggable={pending === null && !readOnly}
                            title={t("Drag {title} to another column", {
                              title: task.title,
                            })}
                            aria-hidden="true"
                            onDragStart={(event) => {
                              if (pending !== null || readOnly) {
                                event.preventDefault();
                                return;
                              }
                              event.dataTransfer.setData(
                                "text/plain",
                                String(task.id),
                              );
                              event.dataTransfer.effectAllowed = "move";
                              const card =
                                event.currentTarget.closest("article");
                              if (card)
                                event.dataTransfer.setDragImage(card, 20, 20);
                              setDragged(task);
                            }}
                            onDragEnd={() => {
                              setDragged(null);
                              setOver(null);
                            }}
                          >
                            <GripVertical size={15} />
                          </span>
                        )}
                        TS-{task.id}
                      </span>
                      <div className="task-actions">
                        <button
                          className="icon-button"
                          title={t("Comments and activity")}
                          aria-label={t("Comments and activity for {title}", {
                            title: task.title,
                          })}
                          onClick={() => onDiscuss(task)}
                          disabled={pending !== null}
                        >
                          <MessageSquare size={14} />
                        </button>
                        {!readOnly && (
                          <>
                            <button
                              className="icon-button"
                              title={t("Edit task")}
                              aria-label={t("Edit {title}", {
                                title: task.title,
                              })}
                              onClick={() => onEdit(task)}
                              disabled={pending !== null}
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              className="icon-button destructive"
                              title={t("Delete task")}
                              aria-label={t("Delete {title}", {
                                title: task.title,
                              })}
                              onClick={() => onDelete(task)}
                              disabled={pending !== null}
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    <h3>
                      <button
                        className="task-title"
                        onClick={() => onDiscuss(task)}
                        disabled={pending !== null}
                      >
                        {task.title}
                      </button>
                    </h3>
                    {task.description && <p>{task.description}</p>}
                    <div className="task-meta">
                      <span
                        className={`priority-badge priority-${task.priority.toLowerCase()}`}
                      >
                        {t(priorityLabels[task.priority])}
                      </span>
                      {date && (
                        <time
                          className={overdue ? "overdue" : ""}
                          dateTime={task.due_date!}
                          title={date.toLocaleString(locale)}
                        >
                          <CalendarDays size={13} />
                          {date.toLocaleDateString(locale, {
                            month: "short",
                            day: "numeric",
                          })}
                          {overdue && ` · ${t("Overdue")}`}
                        </time>
                      )}
                    </div>
                    <div className="task-footer">
                      <span
                        className={`assignee ${assigneeName ? "" : "unassigned"}`}
                        title={assigneeName || t("Unassigned")}
                      >
                        {assigneeName ? (
                          <>
                            <Avatar
                              className="tiny"
                              photo={assignee?.profile?.avatar}
                              name={assigneeName}
                            />
                            <span>{assigneeName}</span>
                          </>
                        ) : (
                          t("Unassigned")
                        )}
                      </span>
                      <label
                        className="sr-only"
                        htmlFor={`task-status-${task.id}`}
                      >
                        {t("Status of {title}", { title: task.title })}
                      </label>
                      <Select
                        id={`task-status-${task.id}`}
                        className="task-status"
                        value={task.status}
                        onChange={(event) =>
                          onStatus(task, event.target.value as TaskStatus)
                        }
                        disabled={pending !== null || readOnly}
                      >
                        {statuses.map((choice) => (
                          <option value={choice.value} key={choice.value}>
                            {t(choice.label)}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </article>
                );
              })}
              {!unavailable && items.length === 0 && (
                <div className="empty-column">
                  <Icon size={23} />
                  <p>
                    {counts && counts[status.value] > 0
                      ? t("More tasks are on another page.")
                      : filtered
                        ? t("No matching tasks.")
                        : t("No tasks in this column.")}
                  </p>
                </div>
              )}
              {!readOnly && (
                <button
                  className="add-card"
                  onClick={() => onCreate(status.value)}
                  disabled={pending !== null}
                >
                  <Plus size={16} />
                  {t("Add task")}
                </button>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
