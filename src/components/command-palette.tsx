import { useEffect, useMemo, useState } from 'react';
import {
  CalendarRange,
  Compass,
  FileText,
  FolderKanban,
  ListChecks,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Users,
} from 'lucide-react';
import { canAccessMenu } from '../lib/permissions';
import { useStore } from '../lib/store';
import { startGuidedTour } from '../lib/tour';
import { Avatar, ModalDialog, ProjectDot } from './shared';

interface CommandActionItem {
  id: string;
  group: string;
  label: string;
  sublabel?: string;
  onSelect: () => void;
  renderLead: () => React.ReactNode;
}

export function CommandPalette() {
  const {
    route,
    isCommandOpen,
    setCommandOpen,
    projects,
    tasks,
    people,
    currentUser,
    rolePermissions,
    resolvedTheme,
    toggleTheme,
    navigate,
    openTaskPanel,
    openNewTaskModal,
    openNewProjectModal,
    openTasksWithFilter,
  } = useStore();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (isCommandOpen) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [isCommandOpen]);

  const items = useMemo<CommandActionItem[]>(() => {
    const projectMap = new Map(projects.map((p) => [p.id, p]));
    const list: CommandActionItem[] = [
      {
        id: 'act-new-task',
        group: 'Quick actions',
        label: 'Create new task',
        sublabel: 'Schedule work on a project',
        onSelect: () => openNewTaskModal(),
        renderLead: () => <Plus className="w-4 h-4" />,
      },
      {
        id: 'act-new-project',
        group: 'Quick actions',
        label: 'Create new project',
        sublabel: 'Add a client project to portfolio',
        onSelect: () => openNewProjectModal(),
        renderLead: () => <Plus className="w-4 h-4" />,
      },
      {
        id: 'act-tour',
        group: 'Quick actions',
        label: 'Start Guide Tour',
        sublabel: 'Interactive walkthrough for this page',
        onSelect: () => startGuidedTour(route.page),
        renderLead: () => <Compass className="w-4 h-4" />,
      },
      {
        id: 'act-theme',
        group: 'Quick actions',
        label: resolvedTheme === 'dark' ? 'Switch to Light theme' : 'Switch to Dark theme',
        onSelect: () => toggleTheme(),
        renderLead: () =>
          resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />,
      },
      ...(canAccessMenu(currentUser, 'timeline', rolePermissions)
        ? [{ id: 'nav-timeline', group: 'Pages', label: 'Go to Dashboard', onSelect: () => navigate('timeline'), renderLead: () => <CalendarRange className="w-4 h-4" /> }]
        : []),
      ...(canAccessMenu(currentUser, 'projects', rolePermissions)
        ? [{ id: 'nav-projects', group: 'Pages', label: 'Go to Projects', onSelect: () => navigate('projects'), renderLead: () => <FolderKanban className="w-4 h-4" /> }]
        : []),
      ...(canAccessMenu(currentUser, 'docs', rolePermissions)
        ? [{ id: 'nav-docs', group: 'Pages', label: 'Go to Docs', onSelect: () => navigate('docs'), renderLead: () => <FileText className="w-4 h-4" /> }]
        : []),
      ...(canAccessMenu(currentUser, 'tasks', rolePermissions)
        ? [{ id: 'nav-tasks', group: 'Pages', label: 'Go to Tasks', onSelect: () => navigate('tasks'), renderLead: () => <ListChecks className="w-4 h-4" /> }]
        : []),
      ...(canAccessMenu(currentUser, 'team', rolePermissions)
        ? [{ id: 'nav-team', group: 'Pages', label: 'Go to Team', onSelect: () => navigate('team'), renderLead: () => <Users className="w-4 h-4" /> }]
        : []),
      ...(canAccessMenu(currentUser, 'settings', rolePermissions)
        ? [{ id: 'nav-settings', group: 'Pages', label: 'Go to Settings', onSelect: () => navigate('settings'), renderLead: () => <Settings className="w-4 h-4" /> }]
        : []),
    ];

    for (const proj of projects) {
      list.push({
        id: `proj-${proj.id}`,
        group: 'Projects',
        label: proj.name,
        sublabel: proj.client,
        onSelect: () => navigate('project', proj.id),
        renderLead: () => <ProjectDot color={proj.color} size={10} />,
      });
    }

    for (const task of tasks) {
      const proj = projectMap.get(task.projectId);
      list.push({
        id: `task-${task.id}`,
        group: 'Tasks',
        label: task.title,
        sublabel: proj ? `${proj.name} · ${proj.client}` : undefined,
        onSelect: () => openTaskPanel(task.id),
        renderLead: () => <ProjectDot color={proj?.color ?? 'amber'} size={8} />,
      });
    }

    for (const person of people) {
      list.push({
        id: `person-${person.id}`,
        group: 'Team',
        label: person.name,
        sublabel: `${person.role} · Filter tasks`,
        onSelect: () => openTasksWithFilter({ ownerId: person.id }),
        renderLead: () => <Avatar person={person} size="xs" />,
      });
    }

    const q = query.trim().toLowerCase();
    if (!q) return list.slice(0, 14);
    return list.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.sublabel && item.sublabel.toLowerCase().includes(q)) ||
        item.group.toLowerCase().includes(q)
    );
  }, [
    navigate,
    openNewProjectModal,
    openNewTaskModal,
    openTaskPanel,
    openTasksWithFilter,
    people,
    projects,
    query,
    resolvedTheme,
    route.page,
    tasks,
    toggleTheme,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  return (
    <ModalDialog
      open={isCommandOpen}
      onClose={() => setCommandOpen(false)}
      ariaLabel="Search or run a command"
      maxWidthClass="max-w-[540px]"
    >
      <div className="p-2">
        <div
          className="flex items-center gap-2.5 px-3.5 py-2.5 border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((i) => (items.length ? (i + 1) % items.length : 0));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((i) =>
                  items.length ? (i - 1 + items.length) % items.length : 0
                );
              } else if (e.key === 'Enter' && items[activeIndex]) {
                e.preventDefault();
                const chosen = items[activeIndex];
                setCommandOpen(false);
                chosen.onSelect();
              }
            }}
            placeholder="Search tasks, projects, people, or commands..."
            className="w-full bg-transparent outline-none text-[14px] font-medium"
            style={{ color: 'var(--text-primary)' }}
          />
          <kbd
            className="px-2 py-0.5 rounded-md text-[11px] font-semibold"
            style={{
              backgroundColor: 'var(--bg-surface-subtle)',
              color: 'var(--text-muted)',
            }}
          >
            Esc
          </kbd>
        </div>

        <div className="max-h-[360px] overflow-y-auto py-1.5 px-1">
          {items.length === 0 ? (
            <div className="py-8 text-center text-[13.5px]" style={{ color: 'var(--text-muted)' }}>
              No matching tasks, projects, or commands
            </div>
          ) : (
            items.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    setCommandOpen(false);
                    item.onSelect();
                  }}
                  style={
                    selected
                      ? { backgroundColor: 'var(--bg-surface-subtle)' }
                      : undefined
                  }
                  className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left transition-colors"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-6 h-6 rounded-full inline-flex items-center justify-center shrink-0"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {item.renderLead()}
                    </span>
                    <span className="truncate text-[13.5px] font-semibold">
                      {item.label}
                    </span>
                    {item.sublabel && (
                      <span
                        className="truncate text-[12px]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {item.sublabel}
                      </span>
                    )}
                  </span>
                  <span
                    className="text-[11px] font-semibold shrink-0"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {item.group}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
