import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Equal,
  Minus,
  Plus,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  calculateOwnerBookingPreview,
  formatEffortDuration,
  getProjectStats,
  getTaskEffortHours,
} from '../lib/capacity';
import { formatDateRange, formatFullDateWithYear, getEndDate } from '../lib/dates';
import { useStore } from '../lib/store';
import { TASK_STATUS_LIST } from '../lib/status';
import type { TaskPriority, TaskStatus } from '../lib/types';
import { DatePickerPopover } from './date-picker';
import { RichTextEditor } from './rich-text-editor';
import { Avatar, ModalDialog, ProjectDot } from './shared';

export function TaskModal() {
  const {
    today,
    projects,
    people,
    tasks,
    currentUser,
    taskModalState,
    closeTaskModal,
    saveTask,
    duplicateTask,
    deleteTask,
    requestConfirm,
  } = useStore();

  const editing = taskModalState.task;

  const [title, setTitle] = useState('');
  const [brief, setBrief] = useState('');
  const [projectId, setProjectId] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);
  const [splitEffort, setSplitEffort] = useState<boolean>(true);
  const [startDate, setStartDate] = useState(today);
  const [durationDays, setDurationDays] = useState(1);
  const [effortHours, setEffortHours] = useState(1);
  const [effortMinutes, setEffortMinutes] = useState(0);
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [priority, setPriority] = useState<TaskPriority>('normal');

  const [openDropdown, setOpenDropdown] = useState<
    'project' | 'owner' | 'members' | 'date' | null
  >(null);
  const dropdownContainerRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    if (!openDropdown) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && !target.closest('[data-dropdown-root]')) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [openDropdown]);

  useEffect(() => {
    if (!taskModalState.open) {
      setOpenDropdown(null);
      return;
    }
    if (editing) {
      setTitle(editing.title);
      setBrief(editing.brief);
      setProjectId(editing.projectId);
      setOwnerId(editing.ownerId);
      setAssigneeIds(editing.assigneeIds ?? []);
      setSplitEffort(editing.splitEffort ?? true);
      setStartDate(editing.startDate);
      setDurationDays(editing.durationDays);
      const totalMinutes = Math.round(getTaskEffortHours(editing) * 60);
      setEffortHours(Math.floor(totalMinutes / 60));
      setEffortMinutes(totalMinutes % 60);
      setStatus(editing.status);
      setPriority(editing.priority);
    } else {
      setTitle('');
      setBrief('');
      setProjectId(taskModalState.defaultProjectId ?? projects[0]?.id ?? '');
      setOwnerId(currentUser.id);
      setAssigneeIds([]);
      setSplitEffort(true);
      setStartDate(today);
      setDurationDays(1);
      setEffortHours(1);
      setEffortMinutes(0);
      setStatus(taskModalState.defaultStatus ?? 'todo');
      setPriority('normal');
    }
    setOpenDropdown(null);
  }, [taskModalState, editing, projects, currentUser.id, today]);

  const selectedProject = projects.find((p) => p.id === projectId) ?? projects[0];
  const selectedOwner = people.find((p) => p.id === ownerId) ?? people[0];
  const computedEnd = getEndDate(startDate, durationDays);

  const projectMemberSet = new Set(
    selectedProject
      ? [
          selectedProject.leadId,
          ...(selectedProject.memberIds ?? []),
          ...getProjectStats(selectedProject, tasks, today).assignedPeopleIds,
        ]
      : []
  );

  const projectOnlyPeople = people.filter((p) => projectMemberSet.has(p.id));
  const sortedOwnerOptions = [...people].sort((a, b) => {
    const aOn = projectMemberSet.has(a.id) ? 0 : 1;
    const bOn = projectMemberSet.has(b.id) ? 0 : 1;
    return aOn - bOn;
  });

  // Only members belonging to the selected project can be assigned
  const extraMemberCandidates =
    projectOnlyPeople.length > 0 ? projectOnlyPeople : sortedOwnerOptions;
  const selectedMembers = extraMemberCandidates.filter((p) => assigneeIds.includes(p.id));

  const handleSelectOwner = (nextOwnerId: string) => {
    setOwnerId(nextOwnerId);
    setOpenDropdown(null);
  };

  const toggleExtraMember = (personId: string) => {
    setAssigneeIds((prev) =>
      prev.includes(personId)
        ? prev.filter((id) => id !== personId)
        : [...prev, personId]
    );
  };

  const taskEffortHours = Number(
    (effortHours + Math.max(0, Math.min(59, effortMinutes)) / 60).toFixed(4)
  );
  const effortLabel = formatEffortDuration(taskEffortHours);

  const allAssignedPeople = selectedMembers;
  const totalParticipantCount = Math.max(1, allAssignedPeople.length);
  const perPersonEffortLabel = formatEffortDuration(
    splitEffort && totalParticipantCount > 1
      ? taskEffortHours / totalParticipantCount
      : taskEffortHours
  );

  // Compute live capacity preview across Owner + all selected Members
  const participantPreviews = allAssignedPeople.map((person) => ({
    person,
    preview: calculateOwnerBookingPreview(
      person,
      {
        id: editing?.id ?? '__new__',
        ownerId: selectedOwner?.id ?? person.id,
        assigneeIds: selectedMembers.map((m) => m.id),
        splitEffort,
        startDate,
        durationDays,
        effortHours: taskEffortHours,
        hoursPerWeek: Number((taskEffortHours * 5).toFixed(2)),
        status,
      },
      tasks,
      today
    ),
  }));

  const overbookedPreviews = participantPreviews.filter(
    (item) => item.preview.isOverbooked
  );

  return (
    <ModalDialog
      open={taskModalState.open}
      onClose={closeTaskModal}
      labelledBy="task-modal-heading"
      maxWidthClass="max-w-[550px]"
    >
      <form
        ref={dropdownContainerRef}
        onSubmit={async (e) => {
          e.preventDefault();
          if (!title.trim() || !selectedProject || !selectedOwner) return;
          const ok = await requestConfirm({
            title: editing ? 'Simpan perubahan task?' : 'Buat task baru?',
            message: editing
              ? `Perubahan pada task "${title.trim()}" akan disimpan.`
              : `Task baru "${title.trim()}" akan ditambahkan ke proyek ${selectedProject.name}.`,
            confirmLabel: editing ? 'Simpan perubahan' : 'Buat task',
            tone: 'primary',
          });
          if (!ok) return;
          saveTask({
            id: editing?.id,
            title,
            brief,
            projectId: selectedProject.id,
            ownerId: selectedOwner.id,
            assigneeIds: selectedMembers.map((m) => m.id),
            splitEffort,
            startDate,
            durationDays,
            effortHours: taskEffortHours,
            status,
            priority,
          });
        }}
        className="p-6 space-y-4 max-h-[90dvh] overflow-y-auto"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {selectedProject && <ProjectDot color={selectedProject.color} size={11} />}
            <h1 id="task-modal-heading" className="text-[18px] font-extrabold tracking-tight">
              {editing ? 'Edit task' : 'New task'}
            </h1>
          </div>
          <button
            type="button"
            onClick={closeTaskModal}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Task Name */}
        <div>
          <label htmlFor="task-title-input" className="block text-[12.5px] font-bold mb-1.5">
            Task name
          </label>
          <input
            id="task-title-input"
            type="text"
            required
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. EV Model Showcase, Dealer Locator API..."
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1.5px solid var(--border-strong)',
            }}
            className="w-full h-11 px-3.5 rounded-xl text-[14px] font-semibold outline-none focus:ring-2 focus:ring-[#639EFF]"
          />
        </div>

        {/* Description / Brief (Rich Text + @Mention) */}
        <div>
          <span className="block text-[12.5px] font-bold mb-1.5">
            Description <span className="font-normal" style={{ color: 'var(--text-muted)' }}>optional · ketik @ untuk mention</span>
          </span>
          <RichTextEditor
            value={brief}
            onChange={setBrief}
            people={people}
            placeholder="Tulis deskripsi, scope, atau ketik @nama untuk mention member..."
          />
        </div>

        {/* Project & Primary Owner Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Project Popover */}
          <div data-dropdown-root className="relative">
            <span className="block text-[12.5px] font-bold mb-1.5">Project</span>
            <button
              type="button"
              onClick={() =>
                setOpenDropdown((cur) => (cur === 'project' ? null : 'project'))
              }
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-strong)',
              }}
              className="w-full h-11 px-3.5 rounded-xl flex items-center justify-between gap-2 text-[13.5px] font-semibold cursor-pointer"
            >
              <span className="flex items-center gap-2.5 truncate">
                {selectedProject && <ProjectDot color={selectedProject.color} size={9} />}
                <span className="truncate">{selectedProject?.name}</span>
              </span>
              <ChevronDown className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
            </button>

            {openDropdown === 'project' && (
              <div
                className="absolute left-0 right-0 mt-1.5 p-1.5 rounded-2xl z-40 space-y-0.5 max-h-60 overflow-y-auto"
                style={{
                  backgroundColor: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  boxShadow: 'var(--shadow-overlay)',
                }}
              >
                {projects.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setProjectId(p.id);
                      setOpenDropdown(null);
                    }}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-[13px] font-semibold hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <ProjectDot color={p.color} size={9} />
                      <span className="truncate">{p.name}</span>
                    </span>
                    {p.id === projectId && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Primary Owner Popover */}
          <div data-dropdown-root className="relative">
            <span className="block text-[12.5px] font-bold mb-1.5">
              Owner <span className="font-normal text-[11.5px]" style={{ color: 'var(--text-muted)' }}>(PM / Assigner)</span>
            </span>
            <button
              type="button"
              onClick={() =>
                setOpenDropdown((cur) => (cur === 'owner' ? null : 'owner'))
              }
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-strong)',
              }}
              className="w-full h-11 px-3 rounded-xl flex items-center justify-between gap-2 text-[13.5px] font-semibold cursor-pointer"
            >
              <span className="flex items-center gap-2 truncate">
                {selectedOwner && <Avatar person={selectedOwner} size="xs" />}
                <span className="truncate">{selectedOwner?.name}</span>
              </span>
              <ChevronDown className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
            </button>

            {openDropdown === 'owner' && (
              <div
                className="absolute right-0 left-0 sm:left-auto sm:w-[256px] mt-1.5 p-2 rounded-[20px] z-40"
                style={{
                  backgroundColor: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  boxShadow: 'var(--shadow-overlay)',
                }}
              >
                <div className="flex items-center justify-between px-2.5 py-1 mb-1">
                  <span className="text-[13px] font-extrabold">Primary owner</span>
                  <button
                    type="button"
                    onClick={() => setOpenDropdown(null)}
                    className="w-6 h-6 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface-subtle)]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="space-y-0.5 max-h-60 overflow-y-auto">
                  {sortedOwnerOptions.map((person) => {
                    const active = person.id === ownerId;
                    const isOnProj = projectMemberSet.has(person.id);
                    return (
                      <button
                        key={person.id}
                        type="button"
                        onClick={() => handleSelectOwner(person.id)}
                        style={
                          active
                            ? { backgroundColor: 'var(--proj-blue-soft)' }
                            : undefined
                        }
                        className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Avatar person={person} size="md" />
                          <span className="min-w-0">
                            <span className="flex items-center gap-1.5">
                              <span className="text-[13px] font-bold truncate">
                                {person.name}
                              </span>
                              {isOnProj && (
                                <span
                                  className="px-1.5 py-0.2 rounded-full text-[9.5px] font-extrabold shrink-0"
                                  style={{
                                    backgroundColor: 'var(--bg-surface-muted)',
                                    color: 'var(--text-secondary)',
                                  }}
                                >
                                  Team
                                </span>
                              )}
                            </span>
                            <span
                              className="block text-[11.5px] truncate"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {person.role}
                            </span>
                          </span>
                        </span>
                        {active && <Check className="w-4 h-4 shrink-0 text-[#3B82F6]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Additional Team Members (Multi-Assign Selector) */}
        <div data-dropdown-root className="relative">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[12.5px] font-bold">
              Team members{' '}
              <span className="font-normal text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                (counted in timeline & workload)
              </span>
            </span>
            {selectedMembers.length > 0 && (
              <button
                type="button"
                onClick={() => setAssigneeIds([])}
                className="text-[11.5px] font-semibold hover:underline cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                Clear ({selectedMembers.length})
              </button>
            )}
          </div>

          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
            className="min-h-11 p-1.5 rounded-xl flex flex-wrap items-center gap-1.5"
          >
            {selectedMembers.map((member) => (
              <span
                key={member.id}
                style={{
                  backgroundColor: 'var(--bg-surface-subtle)',
                  border: '1px solid var(--border-subtle)',
                }}
                className="h-7 pl-1.5 pr-2 rounded-full inline-flex items-center gap-1.5 text-[12px] font-bold"
              >
                <Avatar person={member} size="xs" />
                <span>{member.name}</span>
                <button
                  type="button"
                  onClick={() => toggleExtraMember(member.id)}
                  aria-label={`Remove ${member.name}`}
                  className="w-4 h-4 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface-muted)] cursor-pointer"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}

            <button
              type="button"
              onClick={() =>
                setOpenDropdown((cur) => (cur === 'members' ? null : 'members'))
              }
              style={{
                backgroundColor:
                  openDropdown === 'members'
                    ? 'var(--bg-pill-active)'
                    : 'var(--bg-surface-subtle)',
                color:
                  openDropdown === 'members'
                    ? 'var(--text-pill-active)'
                    : 'var(--text-primary)',
              }}
              className="h-7 px-3 rounded-full inline-flex items-center gap-1.5 text-[12px] font-bold transition-colors cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>
                {selectedMembers.length === 0 ? 'Add members' : 'Add / remove'}
              </span>
            </button>
          </div>

          {openDropdown === 'members' && (
            <div
              className="absolute left-0 right-0 mt-1.5 p-2.5 rounded-[20px] z-40"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                boxShadow: 'var(--shadow-overlay)',
              }}
            >
              <div className="flex items-center justify-between px-2 pb-1.5 mb-1 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                <span className="text-[12.5px] font-extrabold">
                  Assign team members ({selectedMembers.length} selected)
                </span>
                <button
                  type="button"
                  onClick={() => setOpenDropdown(null)}
                  className="px-2.5 py-0.5 rounded-full text-[11.5px] font-bold hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                >
                  Done
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 max-h-56 overflow-y-auto pt-1">
                {extraMemberCandidates.map((person) => {
                  const checked = assigneeIds.includes(person.id);
                  const isOnProj = projectMemberSet.has(person.id);
                  return (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() => toggleExtraMember(person.id)}
                      style={{
                        backgroundColor: checked
                          ? 'var(--proj-blue-soft)'
                          : 'transparent',
                        border: checked
                          ? '1.5px solid #639EFF'
                          : '1px solid transparent',
                      }}
                      className="p-2 rounded-xl flex items-center justify-between gap-2 text-left hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Avatar person={person} size="sm" />
                        <span className="min-w-0">
                          <span className="flex items-center gap-1">
                            <span className="text-[12.5px] font-bold truncate">
                              {person.name}
                            </span>
                            {isOnProj && (
                              <span
                                className="px-1.5 rounded-full text-[9px] font-extrabold shrink-0"
                                style={{
                                  backgroundColor: 'var(--bg-surface-muted)',
                                  color: 'var(--text-secondary)',
                                }}
                              >
                                Team
                              </span>
                            )}
                          </span>
                          <span
                            className="block text-[11px] truncate"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {person.role}
                          </span>
                        </span>
                      </span>
                      {checked && (
                        <Check className="w-4 h-4 shrink-0 text-[#3B82F6]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Schedule Row: Starts + Days + Hours a week */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Starts Custom Date Picker */}
          <div data-dropdown-root className="relative">
            <span className="block text-[12.5px] font-bold mb-1.5">Starts</span>
            <button
              type="button"
              onClick={() =>
                setOpenDropdown((cur) => (cur === 'date' ? null : 'date'))
              }
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-strong)',
              }}
              className="w-full h-11 px-3 rounded-xl flex items-center justify-between gap-1.5 text-[13px] font-bold tabular-nums cursor-pointer"
            >
              <span className="flex items-center gap-2 truncate">
                <Calendar className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-secondary)' }} />
                <span>{formatFullDateWithYear(startDate)}</span>
              </span>
              <ChevronDown className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
            </button>
            <div className="text-[11.5px] mt-1 font-medium tabular-nums" style={{ color: 'var(--text-secondary)' }}>
              {formatDateRange(startDate, computedEnd)}
            </div>

            {openDropdown === 'date' && (
              <div className="absolute left-0 bottom-full mb-2 z-50">
                <DatePickerPopover
                  startDate={startDate}
                  durationDays={durationDays}
                  todayIso={today}
                  onSelectDate={(iso) => setStartDate(iso)}
                  onClose={() => setOpenDropdown(null)}
                />
              </div>
            )}
          </div>

          {/* Days Stepper */}
          <div>
            <span className="block text-[12.5px] font-bold mb-1.5">Days</span>
            <div
              className="h-11 px-2 rounded-xl flex items-center justify-between"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <button
                type="button"
                onClick={() => setDurationDays((d) => Math.max(1, d - 1))}
                aria-label="Decrease days"
                className="w-7 h-7 rounded-lg inline-flex items-center justify-center hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-[14px] font-extrabold tabular-nums">{durationDays}</span>
              <button
                type="button"
                onClick={() => setDurationDays((d) => Math.min(90, d + 1))}
                aria-label="Increase days"
                className="w-7 h-7 rounded-lg inline-flex items-center justify-center hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Hours & Minutes per task Input */}
          <div>
            <span className="block text-[12.5px] font-bold mb-1.5">
              Effort{' '}
              <span className="font-normal text-[11px]" style={{ color: 'var(--text-muted)' }}>
                (Hr : Min)
              </span>
            </span>
            <div
              className="h-11 px-2 rounded-xl flex items-center justify-center gap-1"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <input
                type="number"
                min={0}
                max={240}
                step={1}
                aria-label="Effort hours"
                value={effortHours}
                onChange={(e) => {
                  const val = Math.max(0, Math.min(240, Number(e.target.value) || 0));
                  setEffortHours(val);
                }}
                className="w-10 h-8 text-center rounded-lg text-[14px] font-extrabold tabular-nums bg-transparent outline-none focus:bg-[var(--bg-surface-subtle)]"
              />
              <span className="text-[11.5px] font-bold" style={{ color: 'var(--text-muted)' }}>
                Hr
              </span>
              <span className="text-[13px] font-extrabold mx-0.5" style={{ color: 'var(--text-muted)' }}>
                :
              </span>
              <input
                type="number"
                min={0}
                max={59}
                step={1}
                aria-label="Effort minutes"
                value={effortMinutes}
                onChange={(e) => {
                  const val = Math.max(0, Math.min(59, Number(e.target.value) || 0));
                  setEffortMinutes(val);
                }}
                className="w-10 h-8 text-center rounded-lg text-[14px] font-extrabold tabular-nums bg-transparent outline-none focus:bg-[var(--bg-surface-subtle)]"
              />
              <span className="text-[11.5px] font-bold" style={{ color: 'var(--text-muted)' }}>
                Min
              </span>
            </div>
            <div className="text-[11px] mt-1 font-medium tabular-nums" style={{ color: 'var(--text-secondary)' }}>
              Total effort: {effortLabel}
            </div>
          </div>
        </div>

        {/* Multi-Member Effort Allocation Mode (Shown when >1 person assigned) */}
        {totalParticipantCount > 1 && (
          <div
            className="px-3 py-2 rounded-xl flex flex-wrap items-center justify-between gap-2 text-[12px]"
            style={{
              backgroundColor: 'var(--bg-surface-subtle)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <span className="font-semibold tabular-nums" style={{ color: 'var(--text-secondary)' }}>
              {totalParticipantCount} people assigned ·{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                {perPersonEffortLabel} per person
              </strong>
            </span>
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSplitEffort(true)}
                style={
                  splitEffort
                    ? {
                        backgroundColor: 'var(--bg-pill-active)',
                        color: 'var(--text-pill-active)',
                      }
                    : { color: 'var(--text-secondary)' }
                }
                className="px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer"
              >
                Split {effortLabel}
              </button>
              <button
                type="button"
                onClick={() => setSplitEffort(false)}
                style={
                  !splitEffort
                    ? {
                        backgroundColor: 'var(--bg-pill-active)',
                        color: 'var(--text-pill-active)',
                      }
                    : { color: 'var(--text-secondary)' }
                }
                className="px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer"
              >
                {effortLabel} each
              </button>
            </div>
          </div>
        )}

        {/* Status & Priority */}
        <div className="grid grid-cols-1 gap-3">
          <div>
            <span className="block text-[12.5px] font-bold mb-1.5">Status</span>
            <div
              className="grid grid-cols-3 sm:grid-cols-5 gap-1 p-1 rounded-2xl"
              style={{ backgroundColor: 'var(--bg-surface-subtle)' }}
            >
              {TASK_STATUS_LIST.map((item) => {
                const Icon = item.icon;
                const active = status === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setStatus(item.id)}
                    style={
                      active
                        ? { backgroundColor: item.solid, color: item.fg }
                        : { color: 'var(--text-secondary)' }
                    }
                    className="py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 text-[11.5px] font-bold transition-colors cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-[12.5px] font-bold mb-1.5">Priority</span>
            <div
              className="grid grid-cols-3 gap-1 p-1 rounded-2xl"
              style={{ backgroundColor: 'var(--bg-surface-subtle)' }}
            >
              {(
                [
                  { id: 'high', label: 'High', icon: ArrowUp },
                  { id: 'normal', label: 'Normal', icon: Equal },
                  { id: 'low', label: 'Low', icon: ArrowDown },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = priority === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPriority(item.id)}
                    style={
                      active
                        ? {
                            backgroundColor:
                              item.id === 'high'
                                ? '#F3C144'
                                : 'var(--bg-pill-active)',
                            color:
                              item.id === 'high'
                                ? '#16130A'
                                : 'var(--text-pill-active)',
                          }
                        : { color: 'var(--text-secondary)' }
                    }
                    className="py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 text-[11.5px] font-bold transition-colors cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Capacity Impact Banner (Single or Multi-Member) */}
        {participantPreviews.length > 0 && (
          <div
            className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl text-[12.5px] font-semibold tabular-nums"
            style={{
              backgroundColor:
                overbookedPreviews.length > 0
                  ? 'var(--danger-bg)'
                  : 'var(--success-bg)',
              color:
                overbookedPreviews.length > 0
                  ? 'var(--danger-text)'
                  : 'var(--success-text)',
            }}
          >
            {overbookedPreviews.length > 0 ? (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            )}

            {participantPreviews.length === 1 ? (
              <span>
                {participantPreviews[0].preview.isOverbooked
                  ? `${participantPreviews[0].person.firstName} would be booked ${participantPreviews[0].preview.bookedHours} of ${participantPreviews[0].preview.capacityHours} h over the next 5 workdays (${
                      participantPreviews[0].preview.overHours > 0
                        ? `${participantPreviews[0].preview.overHours} h over`
                        : 'daily limit exceeded'
                    }).`
                  : `${participantPreviews[0].person.firstName} would be booked ${participantPreviews[0].preview.bookedHours} of ${participantPreviews[0].preview.capacityHours} h over the next 5 workdays. ${participantPreviews[0].preview.freeHours} h still free.`}
              </span>
            ) : (
              <div className="space-y-1 flex-1">
                <div>
                  {overbookedPreviews.length > 0
                    ? `Overbooked warning for ${overbookedPreviews
                        .map((o) => o.person.firstName)
                        .join(', ')} over the next 5 workdays:`
                    : `All ${participantPreviews.length} assigned people have capacity over the next 5 workdays:`}
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11.5px] opacity-90">
                  {participantPreviews.map(({ person, preview }) => (
                    <span key={person.id}>
                      {person.firstName}: {preview.bookedHours}/{preview.capacityHours}h
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div
          className="pt-2 border-t flex items-center justify-between gap-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {editing ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  const ok = await requestConfirm({
                    title: 'Hapus task ini?',
                    message: `Task "${editing.title}" akan dihapus secara permanen.`,
                    confirmLabel: 'Hapus task',
                    tone: 'danger',
                  });
                  if (ok) deleteTask(editing.id);
                }}
                style={{
                  backgroundColor: 'var(--danger-bg)',
                  color: 'var(--danger-text)',
                }}
                className="h-10 px-4 rounded-full inline-flex items-center gap-1.5 text-[13px] font-bold hover:opacity-90 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  const ok = await requestConfirm({
                    title: 'Duplikasi task?',
                    message: `Salinan baru dari "${editing.title}" akan dibuat untuk langsung diedit.`,
                    confirmLabel: 'Duplikasi',
                    tone: 'primary',
                  });
                  if (ok) duplicateTask(editing.id);
                }}
                style={{
                  backgroundColor: 'var(--bg-surface-subtle)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
                className="h-10 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[13px] font-bold hover:border-[var(--border-strong)] cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Duplicate</span>
              </button>
            </div>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={closeTaskModal}
              style={{
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              className="h-10 px-4 rounded-full text-[13px] font-bold hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{
                backgroundColor: 'var(--bg-pill-active)',
                color: 'var(--text-pill-active)',
              }}
              className="h-10 px-5 rounded-full text-[13px] font-bold hover:opacity-90 cursor-pointer"
            >
              {editing ? 'Save changes' : 'Create task'}
            </button>
          </div>
        </div>
      </form>
    </ModalDialog>
  );
}
