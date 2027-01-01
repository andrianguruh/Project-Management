import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Check,
  Clock,
  Copy,
  Equal,
  Pencil,
  Plus,
  Send,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  formatEffortDuration,
  getTaskEffortHours,
  getTaskEffortHoursForPerson,
  getTaskEndDate,
  getTaskParticipantIds,
} from '../lib/capacity';
import { formatDateRange, formatTaskStartRelation } from '../lib/dates';
import { sanitizeRichHtml } from '../lib/richtext';
import { useStore } from '../lib/store';
import { TASK_STATUS_LIST } from '../lib/status';
import type { TaskPriority } from '../lib/types';
import { Avatar, ClientBadge } from './shared';

export function TaskDetailPanel() {
  const {
    today,
    tasks,
    projects,
    people,
    selectedTaskId,
    closeTaskPanel,
    openEditTaskModal,
    duplicateTask,
    deleteTask,
    requestConfirm,
    setTaskStatus,
    setTaskPriority,
    toggleTaskAssignee,
    toggleChecklistItem,
    addChecklistItem,
    removeChecklistItem,
    addTaskComment,
  } = useStore();

  const [newCheckText, setNewCheckText] = useState('');
  const [commentText, setCommentText] = useState('');
  const [memberPickerOpen, setMemberPickerOpen] = useState(false);

  const task = tasks.find((t) => t.id === selectedTaskId);
  if (!task) return null;

  const project = projects.find((p) => p.id === task.projectId) ?? projects[0];
  const owner = people.find((p) => p.id === task.ownerId) ?? people[0];
  const coMembers = (task.assigneeIds ?? [])
    .map((id) => people.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const participantIds = getTaskParticipantIds(task);
  const sampleWorkerId = participantIds[0] ?? owner.id;
  const totalTaskEffort = getTaskEffortHours(task);
  const perPersonEffort = getTaskEffortHoursForPerson(task, sampleWorkerId);
  const totalEffortLabel = formatEffortDuration(totalTaskEffort);
  const perPersonEffortLabel = formatEffortDuration(perPersonEffort);

  const endIso = getTaskEndDate(task);
  const doneCheckCount = task.checklist.filter((c) => c.done).length;

  const STATUS_OPTIONS = TASK_STATUS_LIST;

  const PRIORITY_OPTIONS: {
    id: TaskPriority;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'high', label: 'High', icon: ArrowUp },
    { id: 'normal', label: 'Normal', icon: Equal },
    { id: 'low', label: 'Low', icon: ArrowDown },
  ];

  return (
    <aside
      aria-labelledby="task-drawer-title"
      style={{
        backgroundColor: 'var(--bg-surface-elevated)',
        border: '1px solid var(--border-subtle)',
        boxShadow: 'var(--shadow-overlay)',
      }}
      className="fixed top-3 right-3 bottom-3 w-[calc(100vw-24px)] sm:w-[424px] rounded-[24px] z-30 flex flex-col overflow-hidden animate-drawer"
    >
      {/* Top Drawer Bar */}
      <div className="flex items-center justify-between gap-2 px-5 pt-4 pb-2">
        <ClientBadge client={project.name} color={project.color} />
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={async () => {
              const ok = await requestConfirm({
                title: 'Duplikasi task?',
                message: `Salinan baru dari "${task.title}" akan dibuat dan langsung dibuka untuk diedit.`,
                confirmLabel: 'Duplikasi',
                tone: 'primary',
              });
              if (ok) duplicateTask(task.id);
            }}
            aria-label="Duplicate task"
            title="Duplicate task"
            className="w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Copy className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => openEditTaskModal(task)}
            aria-label="Edit task"
            title="Edit task"
            className="w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={async () => {
              const ok = await requestConfirm({
                title: 'Hapus task ini?',
                message: `Task "${task.title}" akan dihapus dari proyek ${project.name}.`,
                confirmLabel: 'Hapus task',
                tone: 'danger',
              });
              if (ok) deleteTask(task.id);
            }}
            aria-label="Delete task"
            title="Delete task"
            className="w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors hover:bg-[var(--danger-bg)] cursor-pointer"
            style={{ color: 'var(--danger-text)' }}
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={closeTaskPanel}
            aria-label="Close task panel"
            className="w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-5 pb-6 space-y-5">
        <div>
          <h2 id="task-drawer-title" className="text-[22px] font-extrabold tracking-tight leading-snug">
            {task.title}
          </h2>
          <p className="text-[13.5px] font-medium mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            {project.client}
          </p>
        </div>

        {/* Status Segmented Control (5 stages) */}
        <div
          className="flex flex-wrap gap-1 p-1 rounded-3xl"
          style={{ backgroundColor: 'var(--bg-surface-subtle)' }}
          role="group"
          aria-label="Task status"
        >
          {STATUS_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = task.status === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTaskStatus(task.id, opt.id)}
                style={
                  active
                    ? { backgroundColor: opt.solid, color: opt.fg }
                    : { color: 'var(--text-secondary)' }
                }
                className="h-9 px-3 flex-1 basis-[30%] rounded-full inline-flex items-center justify-center gap-1.5 text-[12.5px] font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>

        {/* Metadata Table */}
        <div className="space-y-3.5 text-[13.5px]">
          {/* Primary Owner (PM / Assigner) */}
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium w-16 shrink-0" style={{ color: 'var(--text-secondary)' }}>
              Owner
            </span>
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <Avatar person={owner} size="md" />
              <div className="min-w-0">
                <div className="font-bold truncate leading-tight">{owner.name}</div>
                <div className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                  Assigner · {owner.role}
                </div>
              </div>
            </div>
          </div>

          {/* Co-Assigned Team Members */}
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-3">
              <span className="font-medium w-16 shrink-0 pt-1" style={{ color: 'var(--text-secondary)' }}>
                Members
              </span>
              <div className="flex-1 min-w-0 flex flex-wrap items-center gap-1.5">
                {coMembers.map((member) => (
                  <span
                    key={member.id}
                    style={{
                      backgroundColor: 'var(--bg-surface-subtle)',
                      border: '1px solid var(--border-subtle)',
                    }}
                    className="h-7 pl-1.5 pr-2 rounded-full inline-flex items-center gap-1.5 text-[12px] font-bold"
                  >
                    <Avatar person={member} size="xs" />
                    <span>{member.firstName}</span>
                    <button
                      type="button"
                      onClick={() => toggleTaskAssignee(task.id, member.id)}
                      aria-label={`Remove ${member.name}`}
                      className="w-4 h-4 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface-muted)] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}

                <button
                  type="button"
                  onClick={() => setMemberPickerOpen((v) => !v)}
                  style={{
                    backgroundColor: memberPickerOpen
                      ? 'var(--bg-pill-active)'
                      : 'var(--bg-surface-subtle)',
                    color: memberPickerOpen
                      ? 'var(--text-pill-active)'
                      : 'var(--text-primary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                  className="h-7 px-2.5 rounded-full inline-flex items-center gap-1 text-[11.5px] font-bold cursor-pointer"
                >
                  <UserPlus className="w-3 h-3" />
                  <span>{memberPickerOpen ? 'Done' : coMembers.length === 0 ? 'Add members' : 'Add'}</span>
                </button>
              </div>
            </div>

            {memberPickerOpen && (
              <div
                className="p-2.5 rounded-2xl grid grid-cols-2 gap-1 max-h-44 overflow-y-auto"
                style={{
                  backgroundColor: 'var(--bg-surface-subtle)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                {people.map((person) => {
                  const assigned = coMembers.some((m) => m.id === person.id);
                  return (
                      <button
                        key={person.id}
                        type="button"
                        onClick={() => toggleTaskAssignee(task.id, person.id)}
                        style={{
                          backgroundColor: assigned
                            ? 'var(--proj-blue-soft)'
                            : 'var(--bg-surface)',
                          border: assigned
                            ? '1.5px solid #639EFF'
                            : '1px solid var(--border-subtle)',
                        }}
                        className="p-1.5 rounded-xl flex items-center justify-between gap-1.5 text-left cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <Avatar person={person} size="xs" />
                          <span className="text-[12px] font-bold truncate">
                            {person.firstName}
                          </span>
                        </span>
                        {assigned && <Check className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />}
                      </button>
                    );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="font-medium w-16 shrink-0" style={{ color: 'var(--text-secondary)' }}>
              Dates
            </span>
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <span
                className="w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--bg-surface-subtle)', color: 'var(--text-secondary)' }}
              >
                <Calendar className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0 tabular-nums">
                <div className="font-bold leading-tight">{formatDateRange(task.startDate, endIso)}</div>
                <div className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                  {task.durationDays} {task.durationDays === 1 ? 'day' : 'days'} ·{' '}
                  {formatTaskStartRelation(task.startDate, endIso, today)}
                </div>
              </div>
            </div>
          </div>

          <div>
            <div className="font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Priority
            </div>
            <div
              className="grid grid-cols-3 gap-1 p-1 rounded-full"
              style={{ backgroundColor: 'var(--bg-surface-subtle)' }}
              role="group"
              aria-label="Task priority"
            >
              {PRIORITY_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = task.priority === opt.id;
                const activeBg =
                  opt.id === 'high'
                    ? '#F3C144'
                    : opt.id === 'normal'
                      ? '#5BC995'
                      : 'var(--bg-pill-active)';
                const activeFg =
                  opt.id === 'high'
                    ? '#16130A'
                    : opt.id === 'normal'
                      ? '#0A2217'
                      : 'var(--text-pill-active)';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTaskPriority(task.id, opt.id)}
                    style={
                      active
                        ? { backgroundColor: activeBg, color: activeFg }
                        : { color: 'var(--text-secondary)' }
                    }
                    className="h-8 rounded-full inline-flex items-center justify-center gap-1 text-[12.5px] font-bold transition-colors cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="font-medium w-16 shrink-0" style={{ color: 'var(--text-secondary)' }}>
              Effort
            </span>
            <div className="flex items-center gap-2.5 flex-1 min-w-0">
              <span
                className="w-7 h-7 rounded-lg inline-flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--bg-surface-subtle)', color: 'var(--text-secondary)' }}
              >
                <Clock className="w-3.5 h-3.5" />
              </span>
              <div className="tabular-nums">
                {participantIds.length > 1 ? (
                  <>
                    <div className="font-bold leading-tight">
                      {perPersonEffortLabel} per orang ({participantIds.length} orang)
                    </div>
                    <div className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                      {task.splitEffort !== false
                        ? `Total ${totalEffortLabel} dibagi rata`
                        : `Total ${formatEffortDuration(totalTaskEffort * participantIds.length)}`}
                    </div>
                  </>
                ) : (
                  <div className="font-bold leading-tight">{totalEffortLabel}</div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Description / Brief (Rich HTML + @Mentions) */}
        {task.brief && task.brief.replace(/<[^>]+>/g, '').trim().length > 0 && (
          <div
            className="p-3.5 rounded-2xl text-[13px] leading-relaxed rich-text-display"
            style={{
              backgroundColor: 'var(--bg-surface-subtle)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
            dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(task.brief) }}
          />
        )}

        {/* Checklist */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-[14px] font-extrabold">Checklist</h3>
            <span className="text-[12px] font-bold tabular-nums" style={{ color: 'var(--text-secondary)' }}>
              {doneCheckCount} of {task.checklist.length}
            </span>
          </div>

          <div className="space-y-1.5">
            {task.checklist.map((item) => (
              <div
                key={item.id}
                className="group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl hover:bg-[var(--bg-surface-subtle)]"
              >
                <label className="flex items-center gap-2.5 flex-1 min-w-0 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={() => toggleChecklistItem(task.id, item.id)}
                    className="w-4 h-4 rounded accent-[#4DC28D] cursor-pointer"
                  />
                  <span
                    className={`text-[13.5px] font-medium truncate ${
                      item.done ? 'line-through opacity-55' : ''
                    }`}
                  >
                    {item.text}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => removeChecklistItem(task.id, item.id)}
                  aria-label={`Remove ${item.text}`}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded-full hover:bg-[var(--bg-surface-muted)] transition-opacity"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newCheckText.trim()) return;
              addChecklistItem(task.id, newCheckText);
              setNewCheckText('');
            }}
            className="mt-2 flex items-center gap-2"
          >
            <input
              type="text"
              value={newCheckText}
              onChange={(e) => setNewCheckText(e.target.value)}
              placeholder="Add checklist item..."
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
              className="flex-1 h-8 px-3 rounded-full text-[13px] outline-none focus:border-[var(--border-strong)]"
            />
            <button
              type="submit"
              aria-label="Add item"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
              className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:border-[var(--border-strong)] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        {/* Comments */}
        <div className="pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="text-[14px] font-extrabold">Comments</h3>
            <span className="text-[12px] font-bold tabular-nums" style={{ color: 'var(--text-secondary)' }}>
              {task.comments.length}
            </span>
          </div>

          <div className="space-y-2.5 mb-3">
            {task.comments.length === 0 ? (
              <p className="text-[12.5px]" style={{ color: 'var(--text-muted)' }}>
                No comments yet. Share progress or blockers below.
              </p>
            ) : (
              task.comments.map((cm) => {
                const author = people.find((p) => p.id === cm.authorId) ?? owner;
                return (
                  <div
                    key={cm.id}
                    className="p-3 rounded-2xl text-[13px]"
                    style={{ backgroundColor: 'var(--bg-surface-subtle)' }}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="flex items-center gap-2 font-bold">
                        <Avatar person={author} size="xs" />
                        <span>{author.firstName}</span>
                      </span>
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {new Date(cm.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    <div
                      className="leading-snug rich-text-display"
                      style={{ color: 'var(--text-primary)' }}
                      dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(cm.body) }}
                    />
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!commentText.trim()) return;
              addTaskComment(task.id, commentText);
              setCommentText('');
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a comment... (ketik @nama untuk mention)"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
              className="flex-1 h-9 px-3.5 rounded-full text-[13px] outline-none focus:border-[var(--border-strong)]"
            />
            <button
              type="submit"
              aria-label="Send comment"
              style={{
                backgroundColor: 'var(--bg-pill-active)',
                color: 'var(--text-pill-active)',
              }}
              className="w-9 h-9 rounded-full inline-flex items-center justify-center shrink-0 hover:opacity-90 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
