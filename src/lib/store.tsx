import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { deleteDocBlob } from './docs-db';
import { formatDateRange, getEndDate, getTodayISO } from './dates';
import {
  canAccessMenu,
  canAccessPage,
  canManageOtherProfiles,
  getDefaultPermissionsForRole,
  getFirstAllowedPage,
  isAdminRole,
  type RolePermissionsMap,
  type SidebarMenuId,
} from './permissions';
import { CURRENT_SEED_VERSION, createSeedData } from './seed';
import { extractMentionedPersonIds } from './richtext';
import { TASK_STATUS_META } from './status';
import { isSupabaseConfigured, supabase } from './supabase';
import {
  fetchWorkspaceFromSupabase,
  saveWorkspaceToSupabase,
  subscribeWorkspaceChanges,
} from './workspace-sync';
import type {
  DataSnapshot,
  NotificationItem,
  PageName,
  Person,
  Project,
  ProjectDocument,
  ResolvedTheme,
  RouteState,
  Task,
  TaskFilterState,
  TaskPriority,
  TaskStatus,
  ThemePreference,
  UndoToast,
  Workspace,
} from './types';

const STORAGE_KEY = 'pmd_workspace_state_v1';
const LEGACY_STORAGE_KEY = 'loadstar_workspace_state_v1';
const THEME_KEY = 'pmd_theme_v1';
const LEGACY_THEME_KEY = 'loadstar_theme_v1';

interface PersistedData {
  workspace: Workspace;
  people: Person[];
  projects: Project[];
  tasks: Task[];
  documents?: ProjectDocument[];
  rolePermissions?: RolePermissionsMap;
  notifications: NotificationItem[];
  currentUserId: string;
  isSignedIn: boolean;
  seedAnchorDate: string;
  seedVersion?: string;
}

function migrateBranding(parsed: PersistedData, today: string): PersistedData {
  const updatedWorkspace: Workspace = {
    ...parsed.workspace,
    productName:
      !parsed.workspace?.productName || parsed.workspace.productName === 'Loadstar'
        ? 'Project Management Dashboard'
        : parsed.workspace.productName,
    name:
      !parsed.workspace?.name || parsed.workspace.name === 'Fieldnote Studio'
        ? 'Kode Kilat Digital'
        : parsed.workspace.name,
  };

  const normalizedExistingPeople = parsed.people.map((person) => ({
    ...person,
    email: person.email.replace(/@fieldnote\.studio$/i, '@kodekilat.digital'),
  }));

  // Upgrade old sample projects/tasks to Kode Kilat Digital's real 4 projects & tasks
  // while preserving every team member ID the user already added/edited in localStorage!
  if (parsed.seedVersion !== CURRENT_SEED_VERSION) {
    const freshSeed = createSeedData(today);
    const mergedPeople = [...normalizedExistingPeople];

    // Map canonical seed person id (e.g. 'andri', 'yusuf') -> user's existing person.id
    const seedIdToActualId = new Map<string, string>();

    for (const seedPerson of freshSeed.people) {
      const match = mergedPeople.find(
        (ep) =>
          ep.firstName.trim().toLowerCase() === seedPerson.firstName.toLowerCase() ||
          ep.name.trim().toLowerCase() === seedPerson.name.toLowerCase()
      );
      if (match) {
        seedIdToActualId.set(seedPerson.id, match.id);
      } else {
        mergedPeople.push(seedPerson);
        seedIdToActualId.set(seedPerson.id, seedPerson.id);
      }
    }

    const resolvePersonId = (id: string) =>
      seedIdToActualId.get(id) ?? mergedPeople[0]?.id ?? id;

    const remappedProjects: Project[] = freshSeed.projects.map((proj) => ({
      ...proj,
      leadId: resolvePersonId(proj.leadId),
      memberIds: Array.from(
        new Set((proj.memberIds ?? [proj.leadId]).map(resolvePersonId))
      ),
    }));

    const remappedTasks: Task[] = freshSeed.tasks.map((task) => ({
      ...task,
      ownerId: resolvePersonId(task.ownerId),
      assigneeIds: task.assigneeIds
        ? Array.from(new Set(task.assigneeIds.map(resolvePersonId)))
        : [resolvePersonId(task.ownerId)],
      comments: task.comments.map((cm) => ({
        ...cm,
        authorId: resolvePersonId(cm.authorId),
      })),
    }));

    const validCurrentUser = mergedPeople.some((p) => p.id === parsed.currentUserId)
      ? parsed.currentUserId
      : mergedPeople[0]?.id ?? 'andri';

    return {
      ...parsed,
      workspace: updatedWorkspace,
      people: mergedPeople,
      projects: remappedProjects,
      tasks: remappedTasks,
      notifications: freshSeed.notifications,
      currentUserId: validCurrentUser,
      seedVersion: CURRENT_SEED_VERSION,
    };
  }

  return {
    ...parsed,
    workspace: updatedWorkspace,
    people: normalizedExistingPeople,
  };
}

function loadInitialData(): PersistedData {
  const today = getTodayISO();
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ??
      localStorage.getItem(LEGACY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedData;
      if (
        parsed &&
        Array.isArray(parsed.tasks) &&
        Array.isArray(parsed.projects) &&
        Array.isArray(parsed.people)
      ) {
        const migrated = migrateBranding(parsed, today);
        localStorage.removeItem(LEGACY_STORAGE_KEY);
        return migrated;
      }
    }
  } catch {
    // fallback to fresh seed
  }
  const seed = createSeedData(today);
  return {
    ...seed,
    currentUserId: seed.people[0]?.id ?? 'andri',
    isSignedIn: true,
    seedAnchorDate: today,
    seedVersion: CURRENT_SEED_VERSION,
  };
}

function routeToPath(route: RouteState): string {
  switch (route.page) {
    case 'timeline':
      return '/dashboard';
    case 'projects':
      return '/projects';
    case 'project':
      return route.projectId ? `/projects/${encodeURIComponent(route.projectId)}` : '/projects';
    case 'docs':
      return route.projectId ? `/docs/${encodeURIComponent(route.projectId)}` : '/docs';
    case 'tasks':
      return '/tasks';
    case 'team':
      return '/team';
    case 'settings':
      return '/settings';
    default:
      return '/dashboard';
  }
}

function pathToRoute(pathname: string): RouteState {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '/dashboard' || clean === '/timeline') {
    return { page: 'timeline' };
  }
  if (clean === '/projects') {
    return { page: 'projects' };
  }
  if (clean.startsWith('/projects/')) {
    const id = decodeURIComponent(clean.slice('/projects/'.length));
    return id ? { page: 'project', projectId: id } : { page: 'projects' };
  }
  if (clean === '/docs') {
    return { page: 'docs' };
  }
  if (clean.startsWith('/docs/')) {
    const id = decodeURIComponent(clean.slice('/docs/'.length));
    return id ? { page: 'docs', projectId: id } : { page: 'docs' };
  }
  if (clean === '/tasks') {
    return { page: 'tasks' };
  }
  if (clean === '/team') {
    return { page: 'team' };
  }
  if (clean === '/settings') {
    return { page: 'settings' };
  }
  return { page: 'timeline' };
}

function resolveTheme(pref: ThemePreference): ResolvedTheme {
  if (pref === 'light' || pref === 'dark') return pref;
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: light)').matches) {
    return 'light';
  }
  return 'dark';
}

export interface TaskInput {
  id?: string;
  title: string;
  brief: string;
  projectId: string;
  ownerId: string;
  assigneeIds?: string[];
  splitEffort?: boolean;
  startDate: string;
  durationDays: number;
  effortHours: number;
  hoursPerWeek?: number;
  status: TaskStatus;
  priority: TaskPriority;
}

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
}

export interface ProjectInput {
  id?: string;
  name: string;
  client: string;
  color: Project['color'];
  logoUrl?: string;
  leadId: string;
  memberIds: string[];
  startDate: string;
  shipDate: string;
  description?: string;
}

interface StoreContextValue {
  today: string;
  workspace: Workspace;
  people: Person[];
  projects: Project[];
  tasks: Task[];
  documents: ProjectDocument[];
  rolePermissions: RolePermissionsMap;
  notifications: NotificationItem[];
  currentUser: Person;
  isSignedIn: boolean;
  authLoading: boolean;
  authUserEmail: string | null;
  isSupabaseAuthEnabled: boolean;

  // Theme
  themePreference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setThemePreference: (pref: ThemePreference) => void;
  toggleTheme: () => void;

  // Navigation & UI overlays
  route: RouteState;
  navigate: (page: PageName, projectId?: string) => void;
  timelineSpanWeeks: 2 | 6;
  setTimelineSpanWeeks: (weeks: 2 | 6) => void;
  timelineCustomRange: { from: string; to: string };
  setTimelineCustomRange: React.Dispatch<React.SetStateAction<{ from: string; to: string }>>;
  timelineOwnerFilter: string | 'all';
  setTimelineOwnerFilter: (ownerId: string | 'all') => void;
  taskFilters: TaskFilterState;
  setTaskFilters: React.Dispatch<React.SetStateAction<TaskFilterState>>;
  openTasksWithFilter: (patch: Partial<TaskFilterState>) => void;

  // Selected / Modal controls
  selectedTaskId: string | null;
  openTaskPanel: (taskId: string) => void;
  closeTaskPanel: () => void;

  taskModalState: { open: boolean; task?: Task; defaultProjectId?: string; defaultStatus?: TaskStatus };
  openNewTaskModal: (defaults?: { projectId?: string; status?: TaskStatus }) => void;
  openEditTaskModal: (task: Task) => void;
  closeTaskModal: () => void;

  projectModalState: { open: boolean; project?: Project };
  openNewProjectModal: () => void;
  openEditProjectModal: (project: Project) => void;
  closeProjectModal: () => void;

  isTeamModalOpen: boolean;
  teamModalEditPersonId: string | null;
  setTeamModalOpen: (open: boolean, editPersonId?: string | null) => void;

  profileModalPersonId: string | null;
  openProfileModal: (personId?: string) => void;
  closeProfileModal: () => void;

  isCommandOpen: boolean;
  setCommandOpen: (open: boolean) => void;

  isMobileNavOpen: boolean;
  setMobileNavOpen: (open: boolean) => void;

  // Undo Toast
  toast: UndoToast | null;
  dismissToast: () => void;
  undoLastAction: () => void;

  // Global Confirmation Dialog
  confirmDialog: ConfirmDialogOptions | null;
  requestConfirm: (options: ConfirmDialogOptions) => Promise<boolean>;
  resolveConfirm: (confirmed: boolean) => void;

  // Domain Actions
  signIn: (identifier?: string, password?: string) => Promise<{ ok: boolean; error?: string }>;
  signUp: (
    email: string,
    password: string,
    fullName?: string
  ) => Promise<{ ok: boolean; error?: string; needsEmailConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  switchCurrentUser: (personId: string) => void;
  updateWorkspace: (patch: Partial<Workspace>) => void;
  toggleRoleMenuPermission: (role: string, menuId: SidebarMenuId) => void;
  resetRolePermissions: () => void;

  rescheduleTask: (taskId: string, startDate: string, durationDays: number) => void;
  setTaskStatus: (taskId: string, status: TaskStatus) => void;
  setTaskPriority: (taskId: string, priority: TaskPriority) => void;
  toggleTaskAssignee: (taskId: string, personId: string) => void;
  saveTask: (input: TaskInput) => void;
  duplicateTask: (taskId: string) => void;
  deleteTask: (taskId: string) => void;
  deleteTasks: (taskIds: string[]) => void;

  toggleChecklistItem: (taskId: string, itemId: string) => void;
  addChecklistItem: (taskId: string, text: string) => void;
  removeChecklistItem: (taskId: string, itemId: string) => void;
  addTaskComment: (taskId: string, body: string) => void;

  saveProject: (input: ProjectInput) => void;
  toggleProjectMember: (projectId: string, personId: string) => void;
  deleteProject: (projectId: string) => void;

  addProjectDocument: (doc: ProjectDocument) => void;
  removeProjectDocument: (docId: string) => void;

  savePerson: (person: Omit<Person, 'id' | 'initials' | 'firstName'> & { id?: string }) => void;
  removePerson: (personId: string) => void;

  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  deleteNotification: (id: string) => void;
  clearAllNotifications: () => void;
  addNotification: (notif: Omit<NotificationItem, 'id' | 'timeLabel' | 'createdAt' | 'read'>) => void;

  resetDemoData: () => void;
  importWorkspaceJson: (jsonText: string) => boolean;
  exportWorkspaceJson: () => string;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [today] = useState<string>(() => getTodayISO());
  const [data, setData] = useState<PersistedData>(() => loadInitialData());
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [authUserEmail, setAuthUserEmail] = useState<string | null>(null);
  const remoteHydratedRef = useRef<boolean>(false);
  const skipNextRemoteSaveRef = useRef<boolean>(false);
  const latestDataRef = useRef<PersistedData>(data);
  latestDataRef.current = data;

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;

    const syncSession = (email: string | null, fullName?: string) => {
      if (!mounted) return;
      setAuthUserEmail(email);
      if (!email) {
        setData((prev) => (prev.isSignedIn ? { ...prev, isSignedIn: false } : prev));
        return;
      }

      setData((prev) => {
        const matched = prev.people.find(
          (p) => p.email.trim().toLowerCase() === email.trim().toLowerCase()
        );
        if (matched) {
          return {
            ...prev,
            isSignedIn: true,
            currentUserId: matched.id,
          };
        }

        const displayName =
          (fullName && fullName.trim()) ||
          email
            .split('@')[0]
            .replace(/[._-]+/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase());
        const newPerson: Person = {
          id: `user-${Date.now()}`,
          name: displayName,
          firstName: displayName.split(/\s+/)[0] || displayName,
          username: email.split('@')[0].toLowerCase().replace(/[^a-z0-9._-]/g, ''),
          role: 'Project Manager',
          email,
          hoursPerDay: 8,
          initials: computeInitials(displayName),
          avatarBg: '#D4E4FF',
          avatarText: '#19428A',
        };
        return {
          ...prev,
          people: [...prev.people, newPerson],
          isSignedIn: true,
          currentUserId: newPerson.id,
        };
      });
    };

    supabase.auth
      .getSession()
      .then(({ data: sessionData }) => {
        const user = sessionData.session?.user;
        const metaName =
          typeof user?.user_metadata?.full_name === 'string'
            ? user.user_metadata.full_name
            : undefined;
        syncSession(user?.email ?? null, metaName);
      })
      .finally(() => {
        if (mounted) setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      const metaName =
        typeof user?.user_metadata?.full_name === 'string'
          ? user.user_metadata.full_name
          : undefined;
      syncSession(user?.email ?? null, metaName);
      if (mounted) setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (data.seedVersion !== CURRENT_SEED_VERSION) {
      setData((prev) => migrateBranding(prev, today));
    }
  }, [data.seedVersion, today]);

  const [themePreference, setThemePreferenceState] = useState<ThemePreference>(() => {
    try {
      const saved = (localStorage.getItem(THEME_KEY) ??
        localStorage.getItem(LEGACY_THEME_KEY)) as ThemePreference | null;
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch {
      // ignore
    }
    return 'dark';
  });

  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() =>
    resolveTheme(themePreference)
  );

  useEffect(() => {
    const apply = () => {
      const next = resolveTheme(themePreference);
      setResolvedTheme(next);
      document.documentElement.setAttribute('data-theme', next);
      document.documentElement.style.colorScheme = next;
    };
    apply();
    try {
      localStorage.setItem(THEME_KEY, themePreference);
    } catch {
      // ignore
    }
    if (themePreference === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: light)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [themePreference]);

  // Keep browser tab favicon synced with workspace settings
  useEffect(() => {
    const iconHref = data.workspace.faviconUrl || data.workspace.logoUrl;
    let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = iconHref || '/favicon.svg';
  }, [data.workspace.faviconUrl, data.workspace.logoUrl]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore quota errors
    }
  }, [data]);

  // Hydrate & subscribe to Supabase workspace_state once authenticated
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !data.isSignedIn || !authUserEmail) {
      remoteHydratedRef.current = false;
      return;
    }

    let active = true;

    const hydrate = async () => {
      const { data: remote, error } = await fetchWorkspaceFromSupabase();
      if (!active) return;

      if (error) {
        console.warn('[Supabase sync] fetch skipped:', error);
        return;
      }

      if (remote && remote.projects.length > 0) {
        skipNextRemoteSaveRef.current = true;
        remoteHydratedRef.current = true;
        setData((prev) => {
          const matchedUser = remote.people.find(
            (p) => p.email.trim().toLowerCase() === authUserEmail.trim().toLowerCase()
          );
          return {
            ...prev,
            workspace: remote.workspace,
            people: remote.people,
            projects: remote.projects,
            tasks: remote.tasks,
            documents: remote.documents,
            rolePermissions: remote.rolePermissions,
            notifications: remote.notifications,
            currentUserId: matchedUser ? matchedUser.id : prev.currentUserId,
          };
        });
      } else {
        // First time: seed Supabase with current local workspace data
        const snap = latestDataRef.current;
        const res = await saveWorkspaceToSupabase({
          workspace: snap.workspace,
          people: snap.people,
          projects: snap.projects,
          tasks: snap.tasks,
          documents: snap.documents ?? [],
          rolePermissions: snap.rolePermissions ?? {},
          notifications: snap.notifications,
        });
        if (active && res.ok) {
          remoteHydratedRef.current = true;
        }
      }
    };

    void hydrate();

    const unsubscribe = subscribeWorkspaceChanges((remote) => {
      if (!active) return;
      skipNextRemoteSaveRef.current = true;
      setData((prev) => ({
        ...prev,
        workspace: remote.workspace,
        people: remote.people,
        projects: remote.projects,
        tasks: remote.tasks,
        documents: remote.documents,
        rolePermissions: remote.rolePermissions,
        notifications: remote.notifications,
      }));
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [authUserEmail, data.isSignedIn]);

  // Debounced auto-save to Supabase whenever workspace data changes
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !data.isSignedIn || !authUserEmail) return;
    if (!remoteHydratedRef.current) return;
    if (skipNextRemoteSaveRef.current) {
      skipNextRemoteSaveRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      void saveWorkspaceToSupabase({
        workspace: data.workspace,
        people: data.people,
        projects: data.projects,
        tasks: data.tasks,
        documents: data.documents ?? [],
        rolePermissions: data.rolePermissions ?? {},
        notifications: data.notifications,
      });
    }, 500);

    return () => window.clearTimeout(timer);
  }, [
    authUserEmail,
    data.isSignedIn,
    data.workspace,
    data.people,
    data.projects,
    data.tasks,
    data.documents,
    data.rolePermissions,
    data.notifications,
  ]);

  const [route, setRoute] = useState<RouteState>(() => {
    if (typeof window === 'undefined') return { page: 'timeline' };
    return pathToRoute(window.location.pathname);
  });

  // Normalize root "/" to "/dashboard" and listen for browser Back/Forward
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.location.pathname === '/' || window.location.pathname === '/timeline') {
      window.history.replaceState(null, '', '/dashboard');
    }
    const onPopState = () => {
      setRoute(pathToRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);
  const [timelineSpanWeeks, setTimelineSpanWeeks] = useState<2 | 6>(6);
  const [timelineCustomRange, setTimelineCustomRange] = useState<{ from: string; to: string }>({
    from: '',
    to: '',
  });
  const [timelineOwnerFilter, setTimelineOwnerFilter] = useState<string | 'all'>('all');
  const [taskFilters, setTaskFilters] = useState<TaskFilterState>({
    projectId: 'all',
    ownerId: 'all',
    lateOnly: false,
    dateFrom: '',
    dateTo: '',
    groupBy: 'status',
    viewMode: 'list',
    sortDirection: 'asc',
  });

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [taskModalState, setTaskModalState] = useState<{
    open: boolean;
    task?: Task;
    defaultProjectId?: string;
    defaultStatus?: TaskStatus;
  }>({ open: false });

  const [projectModalState, setProjectModalState] = useState<{
    open: boolean;
    project?: Project;
  }>({ open: false });

  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [teamModalEditPersonId, setTeamModalEditPersonId] = useState<string | null>(null);
  const setTeamModalOpen = useCallback((open: boolean, editPersonId?: string | null) => {
    setIsTeamModalOpen(open);
    setTeamModalEditPersonId(open ? editPersonId ?? null : null);
  }, []);

  const [profileModalPersonId, setProfileModalPersonId] = useState<string | null>(null);
  const [isCommandOpen, setCommandOpen] = useState(false);
  const [isMobileNavOpen, setMobileNavOpen] = useState(false);
  const [toast, setToast] = useState<UndoToast | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogOptions | null>(null);
  const confirmResolverRef = useRef<((confirmed: boolean) => void) | null>(null);

  const requestConfirm = useCallback((options: ConfirmDialogOptions): Promise<boolean> => {
    return new Promise((resolve) => {
      if (confirmResolverRef.current) {
        confirmResolverRef.current(false);
      }
      confirmResolverRef.current = resolve;
      setConfirmDialog(options);
    });
  }, []);

  const resolveConfirm = useCallback((confirmed: boolean) => {
    const resolver = confirmResolverRef.current;
    confirmResolverRef.current = null;
    setConfirmDialog(null);
    resolver?.(confirmed);
  }, []);

  // Global keyboard shortcut Ctrl+K / Cmd+K
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (data.isSignedIn) {
          setCommandOpen((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [data.isSignedIn]);

  const pushToast = useCallback((message: string, snapshot?: DataSnapshot) => {
    setToast({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      message,
      snapshot,
    });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const undoLastAction = useCallback(() => {
    setToast((current) => {
      if (current?.snapshot) {
        const snap = current.snapshot;
        setData((prev) => ({
          ...prev,
          tasks: snap.tasks,
          projects: snap.projects,
          people: snap.people,
        }));
      }
      return null;
    });
  }, []);

  const makeSnapshot = useCallback(
    (d: PersistedData): DataSnapshot => ({
      tasks: d.tasks,
      projects: d.projects,
      people: d.people,
    }),
    []
  );

  const navigate = useCallback((page: PageName, projectId?: string) => {
    const nextRoute: RouteState = { page, projectId };
    setRoute(nextRoute);
    if (typeof window !== 'undefined') {
      const nextPath = routeToPath(nextRoute);
      if (window.location.pathname !== nextPath) {
        window.history.pushState(null, '', nextPath);
      }
    }
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openTasksWithFilter = useCallback((patch: Partial<TaskFilterState>) => {
    setTaskFilters((prev) => ({ ...prev, ...patch }));
    setRoute({ page: 'tasks' });
    if (typeof window !== 'undefined' && window.location.pathname !== '/tasks') {
      window.history.pushState(null, '', '/tasks');
    }
    setMobileNavOpen(false);
  }, []);

  const setThemePreference = useCallback((pref: ThemePreference) => {
    setThemePreferenceState(pref);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemePreferenceState((prev) => {
      const current = resolveTheme(prev);
      return current === 'dark' ? 'light' : 'dark';
    });
  }, []);

  const currentUser = useMemo(() => {
    return data.people.find((p) => p.id === data.currentUserId) ?? data.people[0];
  }, [data.people, data.currentUserId]);

  const rolePermissions = data.rolePermissions ?? {};

  // Auto-redirect if user switches to a role that cannot access the current page
  useEffect(() => {
    if (!currentUser) return;
    if (!canAccessPage(currentUser, route.page, rolePermissions)) {
      const fallback = getFirstAllowedPage(currentUser, rolePermissions);
      setRoute({ page: fallback });
      if (typeof window !== 'undefined') {
        const nextPath = routeToPath({ page: fallback });
        if (window.location.pathname !== nextPath) {
          window.history.replaceState(null, '', nextPath);
        }
      }
    }
  }, [currentUser, route.page, rolePermissions]);

  const openProfileModal = useCallback(
    (personId?: string) => {
      const targetId = personId ?? currentUser.id;
      if (targetId !== currentUser.id && !canManageOtherProfiles(currentUser)) {
        return;
      }
      setProfileModalPersonId(targetId);
    },
    [currentUser]
  );

  const closeProfileModal = useCallback(() => setProfileModalPersonId(null), []);

  const toggleRoleMenuPermission = useCallback(
    (role: string, menuId: SidebarMenuId) => {
      if (!canManageOtherProfiles(currentUser)) return;
      if (menuId === 'settings' && !isAdminRole(role)) return;
      const roleKey = role.trim();
      setData((prev) => {
        const currentMap = prev.rolePermissions ?? {};
        const base = currentMap[roleKey] ?? getDefaultPermissionsForRole(roleKey);
        const nextVal = !canAccessMenu({ role: roleKey }, menuId, currentMap);
        return {
          ...prev,
          rolePermissions: {
            ...currentMap,
            [roleKey]: {
              ...base,
              [menuId]: nextVal,
            },
          },
        };
      });
    },
    [currentUser]
  );

  const resetRolePermissions = useCallback(() => {
    if (!canManageOtherProfiles(currentUser)) return;
    setData((prev) => ({ ...prev, rolePermissions: {} }));
    pushToast('Role permissions reset to defaults');
  }, [currentUser, pushToast]);

  const signIn = useCallback(
    async (identifier?: string, password?: string): Promise<{ ok: boolean; error?: string }> => {
      const rawIdentifier = (identifier ?? '').trim();
      const q = rawIdentifier.toLowerCase();
      const matched = q
        ? data.people.find(
            (p) =>
              p.email.toLowerCase() === q ||
              (p.username && p.username.toLowerCase() === q) ||
              p.firstName.toLowerCase() === q
          )
        : undefined;

      if (isSupabaseConfigured && supabase) {
        const resolvedEmail = rawIdentifier.includes('@')
          ? rawIdentifier
          : matched?.email ?? '';
        if (!resolvedEmail) {
          return { ok: false, error: 'Masukkan email yang terdaftar di Supabase Auth.' };
        }
        if (!password || password === '••••••••••••••') {
          return { ok: false, error: 'Masukkan password akun Supabase Anda.' };
        }
        const { error } = await supabase.auth.signInWithPassword({
          email: resolvedEmail,
          password,
        });
        if (error) {
          return { ok: false, error: error.message };
        }
        return { ok: true };
      }

      if (matched && matched.password && password && password !== matched.password && password !== '••••••••••••••') {
        return { ok: false, error: 'Password tidak sesuai untuk akun tersebut.' };
      }

      setData((prev) => ({
        ...prev,
        isSignedIn: true,
        currentUserId: matched ? matched.id : prev.currentUserId,
      }));
      return { ok: true };
    },
    [data.people]
  );

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      fullName?: string
    ): Promise<{ ok: boolean; error?: string; needsEmailConfirmation?: boolean }> => {
      if (!isSupabaseConfigured || !supabase) {
        return { ok: false, error: 'Supabase belum dikonfigurasi.' };
      }
      const cleanEmail = email.trim();
      if (!cleanEmail || !password) {
        return { ok: false, error: 'Email dan password wajib diisi.' };
      }
      const { data: signUpData, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: fullName?.trim() || undefined,
          },
        },
      });
      if (error) {
        return { ok: false, error: error.message };
      }
      return {
        ok: true,
        needsEmailConfirmation: !signUpData.session,
      };
    },
    []
  );

  const signOut = useCallback(async () => {
    setSelectedTaskId(null);
    setCommandOpen(false);
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setData((prev) => ({ ...prev, isSignedIn: false }));
  }, []);

  const switchCurrentUser = useCallback((personId: string) => {
    setData((prev) => ({ ...prev, currentUserId: personId }));
  }, []);

  const updateWorkspace = useCallback(
    (patch: Partial<Workspace>) => {
      setData((prev) => ({
        ...prev,
        workspace: { ...prev.workspace, ...patch },
      }));
      pushToast('Workspace settings saved');
    },
    [pushToast]
  );

  const rescheduleTask = useCallback(
    (taskId: string, startDate: string, durationDays: number) => {
      const clampedDuration = Math.max(1, Math.round(durationDays));
      setData((prev) => {
        const target = prev.tasks.find((t) => t.id === taskId);
        if (!target) return prev;
        if (target.startDate === startDate && target.durationDays === clampedDuration) {
          return prev;
        }
        const snap = makeSnapshot(prev);
        const endIso = getEndDate(startDate, clampedDuration);
        pushToast(`${target.title} now runs ${formatDateRange(startDate, endIso)}`, snap);
        return {
          ...prev,
          tasks: prev.tasks.map((t) =>
            t.id === taskId
              ? { ...t, startDate, durationDays: clampedDuration }
              : t
          ),
        };
      });
    },
    [makeSnapshot, pushToast]
  );

  const setTaskStatus = useCallback(
    (taskId: string, status: TaskStatus) => {
      const statusLabel = TASK_STATUS_META[status].label;
      setData((prev) => {
        const target = prev.tasks.find((t) => t.id === taskId);
        if (!target || target.status === status) return prev;
        const snap = makeSnapshot(prev);
        pushToast(`${target.title} moved to ${statusLabel}`, snap);
        const statusNotif: NotificationItem = {
          id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          title: `${target.title} → ${statusLabel}`,
          detail: `Status task diperbarui menjadi ${statusLabel}.`,
          timeLabel: 'Baru saja',
          createdAt: new Date().toISOString(),
          read: false,
          kind: status === 'revision' ? 'late' : 'schedule',
          taskId: target.id,
          projectId: target.projectId,
          targetPage: 'tasks',
        };
        return {
          ...prev,
          notifications: [statusNotif, ...prev.notifications].slice(0, 50),
          tasks: prev.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  status,
                  completedAt: status === 'done' ? today : undefined,
                }
              : t
          ),
        };
      });
    },
    [makeSnapshot, pushToast, today]
  );

  const setTaskPriority = useCallback(
    (taskId: string, priority: TaskPriority) => {
      setData((prev) => {
        const target = prev.tasks.find((t) => t.id === taskId);
        if (!target || target.priority === priority) return prev;
        const snap = makeSnapshot(prev);
        pushToast(`${target.title} priority set to ${priority}`, snap);
        return {
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, priority } : t)),
        };
      });
    },
    [makeSnapshot, pushToast]
  );

  const toggleTaskAssignee = useCallback(
    (taskId: string, personId: string) => {
      setData((prev) => {
        const target = prev.tasks.find((t) => t.id === taskId);
        const person = prev.people.find((p) => p.id === personId);
        if (!target || !person) return prev;

        const currentSet = new Set(target.assigneeIds ?? []);
        const snap = makeSnapshot(prev);
        const isRemoving = currentSet.has(personId);
        if (isRemoving) {
          currentSet.delete(personId);
          pushToast(`${person.firstName} removed from ${target.title}`, snap);
        } else {
          currentSet.add(personId);
          pushToast(`${person.firstName} assigned to ${target.title}`, snap);
        }

        const updatedProjects = isRemoving
          ? prev.projects
          : prev.projects.map((pr) => {
              if (pr.id !== target.projectId) return pr;
              const set = new Set(pr.memberIds ?? [pr.leadId]);
              set.add(pr.leadId);
              set.add(personId);
              return { ...pr, memberIds: Array.from(set) };
            });

        return {
          ...prev,
          projects: updatedProjects,
          tasks: prev.tasks.map((t) =>
            t.id === taskId ? { ...t, assigneeIds: Array.from(currentSet) } : t
          ),
        };
      });
    },
    [makeSnapshot, pushToast]
  );

  const saveTask = useCallback(
    (input: TaskInput) => {
      const cleanedAssignees = Array.from(
        new Set((input.assigneeIds ?? []).filter(Boolean))
      );
      const splitEffort = input.splitEffort ?? true;

      setData((prev) => {
        const snap = makeSnapshot(prev);
        // Ensure task owner and all co-assignees are included in the project's memberIds
        const updatedProjects = prev.projects.map((p) => {
          if (p.id !== input.projectId) return p;
          const existing = new Set(p.memberIds ?? [p.leadId]);
          existing.add(p.leadId);
          existing.add(input.ownerId);
          for (const aid of cleanedAssignees) {
            existing.add(aid);
          }
          return { ...p, memberIds: Array.from(existing) };
        });

        const buildMentionNotifs = (taskId: string, taskTitle: string, briefHtml: string): NotificationItem[] => {
          const mentionedIds = extractMentionedPersonIds(briefHtml, prev.people);
          const author = prev.people.find((p) => p.id === prev.currentUserId);
          const authorName = author?.firstName ?? 'Someone';
          return mentionedIds.map((pid) => {
            const targetPerson = prev.people.find((p) => p.id === pid);
            return {
              id: `notif-mention-${Date.now()}-${pid}-${Math.random().toString(36).slice(2, 5)}`,
              title: `${authorName} mentioned @${targetPerson?.firstName ?? pid}`,
              detail: `Di deskripsi task "${taskTitle.trim()}"`,
              timeLabel: 'Baru saja',
              createdAt: new Date().toISOString(),
              read: false,
              kind: 'comment' as const,
              taskId,
              projectId: input.projectId,
              targetPage: 'tasks' as const,
            };
          });
        };

        if (input.id) {
          const mentionNotifs = buildMentionNotifs(input.id, input.title, input.brief);
          pushToast(`${input.title} saved`, snap);
          return {
            ...prev,
            projects: updatedProjects,
            notifications:
              mentionNotifs.length > 0
                ? [...mentionNotifs, ...prev.notifications].slice(0, 50)
                : prev.notifications,
            tasks: prev.tasks.map((t) =>
              t.id === input.id
                ? {
                    ...t,
                    title: input.title.trim(),
                    brief: input.brief.trim(),
                    projectId: input.projectId,
                    ownerId: input.ownerId,
                    assigneeIds: cleanedAssignees,
                    splitEffort,
                    startDate: input.startDate,
                    durationDays: Math.max(1, input.durationDays),
                    effortHours: Math.max(0, input.effortHours),
                    hoursPerWeek: Number((Math.max(0, input.effortHours) * 5).toFixed(2)),
                    status: input.status,
                    priority: input.priority,
                    completedAt:
                      input.status === 'done' ? t.completedAt ?? today : undefined,
                  }
                : t
            ),
          };
        }

        const newTask: Task = {
          id: `task-${Date.now()}`,
          title: input.title.trim(),
          brief: input.brief.trim(),
          projectId: input.projectId,
          ownerId: input.ownerId,
          assigneeIds: cleanedAssignees,
          splitEffort,
          startDate: input.startDate,
          durationDays: Math.max(1, input.durationDays),
          effortHours: Math.max(0, input.effortHours),
          hoursPerWeek: Number((Math.max(0, input.effortHours) * 5).toFixed(2)),
          status: input.status,
          priority: input.priority,
          completedAt: input.status === 'done' ? today : undefined,
          checklist: [],
          comments: [],
        };
        const mentionNotifs = buildMentionNotifs(newTask.id, newTask.title, newTask.brief);
        pushToast(`${newTask.title} added`, snap);
        return {
          ...prev,
          projects: updatedProjects,
          notifications:
            mentionNotifs.length > 0
              ? [...mentionNotifs, ...prev.notifications].slice(0, 50)
              : prev.notifications,
          tasks: [...prev.tasks, newTask],
        };
      });
      setTaskModalState({ open: false });
    },
    [makeSnapshot, pushToast, today]
  );

  const duplicateTask = useCallback(
    (taskId: string) => {
      let createdCopy: Task | null = null;
      setData((prev) => {
        const source = prev.tasks.find((t) => t.id === taskId);
        if (!source) return prev;
        const snap = makeSnapshot(prev);
        const now = Date.now();
        createdCopy = {
          ...source,
          id: `task-${now}`,
          title: `${source.title} (Copy)`,
          status: 'todo',
          completedAt: undefined,
          checklist: source.checklist.map((c, idx) => ({
            ...c,
            id: `chk-${now}-${idx}`,
            done: false,
          })),
          comments: [],
        };
        pushToast(`Duplicated "${source.title}"`, snap);
        return {
          ...prev,
          tasks: [...prev.tasks, createdCopy],
        };
      });
      if (createdCopy) {
        setSelectedTaskId((createdCopy as Task).id);
        setTaskModalState({ open: true, task: createdCopy });
      }
    },
    [makeSnapshot, pushToast]
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      setData((prev) => {
        const target = prev.tasks.find((t) => t.id === taskId);
        if (!target) return prev;
        const snap = makeSnapshot(prev);
        pushToast(`${target.title} deleted`, snap);
        return {
          ...prev,
          tasks: prev.tasks.filter((t) => t.id !== taskId),
        };
      });
      setSelectedTaskId((cur) => (cur === taskId ? null : cur));
      setTaskModalState({ open: false });
    },
    [makeSnapshot, pushToast]
  );

  const deleteTasks = useCallback(
    (taskIds: string[]) => {
      const idSet = new Set(taskIds);
      if (idSet.size === 0) return;
      setData((prev) => {
        const count = prev.tasks.filter((t) => idSet.has(t.id)).length;
        if (count === 0) return prev;
        const snap = makeSnapshot(prev);
        pushToast(`${count} task${count > 1 ? 's' : ''} deleted`, snap);
        return {
          ...prev,
          tasks: prev.tasks.filter((t) => !idSet.has(t.id)),
        };
      });
      setSelectedTaskId((cur) => (cur && idSet.has(cur) ? null : cur));
    },
    [makeSnapshot, pushToast]
  );

  const toggleChecklistItem = useCallback((taskId: string, itemId: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              checklist: t.checklist.map((item) =>
                item.id === itemId ? { ...item, done: !item.done } : item
              ),
            }
          : t
      ),
    }));
  }, []);

  const addChecklistItem = useCallback((taskId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              checklist: [
                ...t.checklist,
                { id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, text: trimmed, done: false },
              ],
            }
          : t
      ),
    }));
  }, []);

  const removeChecklistItem = useCallback((taskId: string, itemId: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              checklist: t.checklist.filter((item) => item.id !== itemId),
            }
          : t
      ),
    }));
  }, []);

  const addTaskComment = useCallback((taskId: string, body: string) => {
    const trimmed = body.trim();
    if (!trimmed) return;
    setData((prev) => {
      const targetTask = prev.tasks.find((t) => t.id === taskId);
      const author = prev.people.find((p) => p.id === prev.currentUserId);
      const authorName = author?.firstName ?? 'Someone';
      const mentionedIds = extractMentionedPersonIds(trimmed, prev.people);
      const mentionNotifs: NotificationItem[] = mentionedIds.map((pid) => {
        const targetPerson = prev.people.find((p) => p.id === pid);
        return {
          id: `notif-cm-mention-${Date.now()}-${pid}-${Math.random().toString(36).slice(2, 5)}`,
          title: `${authorName} mentioned @${targetPerson?.firstName ?? pid}`,
          detail: `Di komentar task "${targetTask?.title ?? 'Task'}": ${trimmed.slice(0, 80)}`,
          timeLabel: 'Baru saja',
          createdAt: new Date().toISOString(),
          read: false,
          kind: 'comment',
          taskId,
          projectId: targetTask?.projectId,
          targetPage: 'tasks',
        };
      });

      return {
        ...prev,
        notifications:
          mentionNotifs.length > 0
            ? [...mentionNotifs, ...prev.notifications].slice(0, 50)
            : prev.notifications,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                comments: [
                  ...t.comments,
                  {
                    id: `cm-${Date.now()}`,
                    authorId: prev.currentUserId,
                    body: trimmed,
                    createdAt: new Date().toISOString(),
                  },
                ],
              }
            : t
        ),
      };
    });
  }, []);

  const saveProject = useCallback(
    (input: ProjectInput) => {
      let targetProjectId = input.id;
      const uniqueMembers = Array.from(new Set([input.leadId, ...input.memberIds]));
      setData((prev) => {
        const snap = makeSnapshot(prev);
        if (input.id) {
          const allowedSet = new Set(uniqueMembers);
          const updatedTasks = prev.tasks.map((t) => {
            if (t.projectId !== input.id) return t;
            const nextOwnerId = allowedSet.has(t.ownerId) ? t.ownerId : input.leadId;
            const nextAssignees = t.assigneeIds
              ? t.assigneeIds.filter((id) => allowedSet.has(id))
              : undefined;
            if (
              nextOwnerId === t.ownerId &&
              (nextAssignees?.length ?? 0) === (t.assigneeIds?.length ?? 0)
            ) {
              return t;
            }
            return {
              ...t,
              ownerId: nextOwnerId,
              assigneeIds: nextAssignees,
            };
          });

          pushToast(`${input.name} updated`, snap);
          return {
            ...prev,
            projects: prev.projects.map((p) =>
              p.id === input.id
                ? {
                    ...p,
                    name: input.name.trim(),
                    client: input.client.trim(),
                    color: input.color,
                    logoUrl: input.logoUrl || undefined,
                    leadId: input.leadId,
                    memberIds: uniqueMembers,
                    startDate: input.startDate,
                    shipDate: input.shipDate,
                    description: input.description?.trim(),
                  }
                : p
            ),
            tasks: updatedTasks,
          };
        }

        const newId = `proj-${Date.now()}`;
        targetProjectId = newId;
        const created: Project = {
          id: newId,
          name: input.name.trim(),
          client: input.client.trim(),
          color: input.color,
          logoUrl: input.logoUrl || undefined,
          leadId: input.leadId,
          memberIds: uniqueMembers,
          startDate: input.startDate,
          shipDate: input.shipDate,
          description: input.description?.trim(),
        };
        pushToast(`${created.name} created`, snap);
        return {
          ...prev,
          projects: [...prev.projects, created],
        };
      });
      setProjectModalState({ open: false });
      if (!input.id && targetProjectId) {
        setRoute({ page: 'project', projectId: targetProjectId });
      }
    },
    [makeSnapshot, pushToast]
  );

  const toggleProjectMember = useCallback(
    (projectId: string, personId: string) => {
      setData((prev) => {
        const proj = prev.projects.find((p) => p.id === projectId);
        const person = prev.people.find((pe) => pe.id === personId);
        if (!proj || !person) return prev;
        if (proj.leadId === personId) return prev; // Lead is always on the project

        const taskOwners = prev.tasks
          .filter((t) => t.projectId === projectId)
          .map((t) => t.ownerId);
        const currentSet = new Set([
          proj.leadId,
          ...(proj.memberIds ?? []),
          ...taskOwners,
        ]);

        const isRemoving = currentSet.has(personId);
        if (isRemoving && taskOwners.includes(personId)) {
          // Cannot remove if they actively own tasks on this project without reassigning, or reassign their tasks to lead
          const snap = makeSnapshot(prev);
          currentSet.delete(personId);
          pushToast(
            `${person.firstName} removed from ${proj.name} (tasks reassigned to lead)`,
            snap
          );
          return {
            ...prev,
            projects: prev.projects.map((p) =>
              p.id === projectId ? { ...p, memberIds: Array.from(currentSet) } : p
            ),
            tasks: prev.tasks.map((t) =>
              t.projectId === projectId && t.ownerId === personId
                ? { ...t, ownerId: proj.leadId }
                : t
            ),
          };
        }

        const snap = makeSnapshot(prev);
        if (isRemoving) {
          currentSet.delete(personId);
          pushToast(`${person.firstName} removed from ${proj.name}`, snap);
        } else {
          currentSet.add(personId);
          pushToast(`${person.firstName} added to ${proj.name}`, snap);
        }

        return {
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === projectId ? { ...p, memberIds: Array.from(currentSet) } : p
          ),
        };
      });
    },
    [makeSnapshot, pushToast]
  );

  const deleteProject = useCallback(
    (projectId: string) => {
      setData((prev) => {
        if (prev.projects.length <= 1) return prev;
        const target = prev.projects.find((p) => p.id === projectId);
        if (!target) return prev;
        const snap = makeSnapshot(prev);
        pushToast(`${target.name} removed`, snap);
        return {
          ...prev,
          projects: prev.projects.filter((p) => p.id !== projectId),
          tasks: prev.tasks.filter((t) => t.projectId !== projectId),
        };
      });
      setProjectModalState({ open: false });
      setRoute({ page: 'projects' });
    },
    [makeSnapshot, pushToast]
  );

  const savePerson = useCallback(
    (personInput: Omit<Person, 'id' | 'initials' | 'firstName'> & { id?: string }) => {
      const trimmedName = personInput.name.trim();
      const firstName = trimmedName.split(/\s+/)[0] || trimmedName;
      const initials = computeInitials(trimmedName);
      const normalizedUsername =
        personInput.username?.trim().toLowerCase().replace(/\s+/g, '.') ||
        firstName.toLowerCase();

      setData((prev) => {
        const snap = makeSnapshot(prev);
        if (personInput.id) {
          pushToast(`${trimmedName} updated`, snap);
          return {
            ...prev,
            people: prev.people.map((p) =>
              p.id === personInput.id
                ? {
                    ...p,
                    ...personInput,
                    name: trimmedName,
                    firstName,
                    initials,
                    username: normalizedUsername,
                  }
                : p
            ),
          };
        }
        const created: Person = {
          id: `person-${Date.now()}`,
          name: trimmedName,
          firstName,
          initials,
          username: normalizedUsername,
          email: personInput.email.trim(),
          password: personInput.password,
          role: personInput.role.trim(),
          avatarBg: personInput.avatarBg,
          avatarText: personInput.avatarText,
          avatarUrl: personInput.avatarUrl,
          hoursPerDay: personInput.hoursPerDay,
        };
        pushToast(`${created.name} joined the team`, snap);
        return {
          ...prev,
          people: [...prev.people, created],
        };
      });
    },
    [makeSnapshot, pushToast]
  );

  const removePerson = useCallback(
    (personId: string) => {
      setData((prev) => {
        if (prev.people.length <= 1) return prev;
        const fallback = prev.people.find((p) => p.id !== personId)!;
        const removed = prev.people.find((p) => p.id === personId);
        if (!removed) return prev;
        const snap = makeSnapshot(prev);
        pushToast(`${removed.name} removed`, snap);
        return {
          ...prev,
          people: prev.people.filter((p) => p.id !== personId),
          currentUserId: prev.currentUserId === personId ? fallback.id : prev.currentUserId,
          projects: prev.projects.map((pr) => ({
            ...pr,
            leadId: pr.leadId === personId ? fallback.id : pr.leadId,
            memberIds: pr.memberIds
              ? Array.from(
                  new Set(
                    pr.memberIds
                      .filter((id) => id !== personId)
                      .concat(pr.leadId === personId ? [fallback.id] : [])
                  )
                )
              : undefined,
          })),
          tasks: prev.tasks.map((t) => ({
            ...t,
            ownerId: t.ownerId === personId ? fallback.id : t.ownerId,
            assigneeIds: t.assigneeIds
              ? t.assigneeIds.filter((id) => id !== personId && id !== (t.ownerId === personId ? fallback.id : t.ownerId))
              : undefined,
          })),
        };
      });
    },
    [makeSnapshot, pushToast]
  );

  const markNotificationRead = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const deleteNotification = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        notifications: prev.notifications.filter((n) => n.id !== id),
      }));
      pushToast('Notification deleted');
    },
    [pushToast]
  );

  const clearAllNotifications = useCallback(() => {
    setData((prev) => ({
      ...prev,
      notifications: [],
    }));
    pushToast('All notifications cleared');
  }, [pushToast]);

  const addNotification = useCallback(
    (notif: Omit<NotificationItem, 'id' | 'timeLabel' | 'createdAt' | 'read'>) => {
      const item: NotificationItem = {
        ...notif,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        timeLabel: 'Baru saja',
        createdAt: new Date().toISOString(),
        read: false,
      };
      setData((prev) => ({
        ...prev,
        notifications: [item, ...prev.notifications].slice(0, 50),
      }));
    },
    []
  );

  const resetDemoData = useCallback(() => {
    const seed = createSeedData(today);
    setData({
      ...seed,
      currentUserId: seed.people[0]?.id ?? 'andri',
      isSignedIn: true,
      seedAnchorDate: today,
      seedVersion: CURRENT_SEED_VERSION,
    });
    setSelectedTaskId(null);
    pushToast('Workspace reset to Kode Kilat Digital defaults');
  }, [pushToast, today]);

  const exportWorkspaceJson = useCallback(() => {
    return JSON.stringify(data, null, 2);
  }, [data]);

  const importWorkspaceJson = useCallback(
    (jsonText: string): boolean => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<PersistedData>;
        if (
          parsed &&
          Array.isArray(parsed.people) &&
          parsed.people.length > 0 &&
          Array.isArray(parsed.projects) &&
          Array.isArray(parsed.tasks)
        ) {
          setData((prev) => ({
            ...prev,
            workspace: parsed.workspace ?? prev.workspace,
            people: parsed.people!,
            projects: parsed.projects!,
            tasks: parsed.tasks!,
            notifications: Array.isArray(parsed.notifications)
              ? parsed.notifications
              : prev.notifications,
            currentUserId: parsed.people![0].id,
          }));
          pushToast('Workspace imported successfully');
          return true;
        }
      } catch {
        // invalid JSON
      }
      return false;
    },
    [pushToast]
  );

  const addProjectDocument = useCallback(
    (doc: ProjectDocument) => {
      const isUrlDoc = Boolean(doc.externalUrl);
      setData((prev) => {
        const existing = prev.documents ?? [];
        const replaced = existing.filter(
          (d) =>
            !(
              d.projectId === doc.projectId &&
              d.docTypeId === doc.docTypeId &&
              Boolean(d.externalUrl) === isUrlDoc
            )
        );
        for (const old of existing) {
          if (
            old.projectId === doc.projectId &&
            old.docTypeId === doc.docTypeId &&
            Boolean(old.externalUrl) === isUrlDoc &&
            old.id !== doc.id &&
            !old.externalUrl
          ) {
            void deleteDocBlob(old.id);
          }
        }
        return {
          ...prev,
          documents: [...replaced, doc],
        };
      });
      pushToast(isUrlDoc ? `Saved link ${doc.fileName}` : `Uploaded ${doc.fileName}`);
    },
    [pushToast]
  );

  const removeProjectDocument = useCallback(
    (docId: string) => {
      setData((prev) => {
        const target = (prev.documents ?? []).find((d) => d.id === docId);
        if (!target) return prev;
        void deleteDocBlob(docId);
        pushToast(`Removed ${target.fileName}`);
        return {
          ...prev,
          documents: (prev.documents ?? []).filter((d) => d.id !== docId),
        };
      });
    },
    [pushToast]
  );

  const value: StoreContextValue = {
    today,
    workspace: data.workspace,
    people: data.people,
    projects: data.projects,
    tasks: data.tasks,
    documents: data.documents ?? [],
    rolePermissions,
    notifications: data.notifications,
    currentUser,
    isSignedIn: data.isSignedIn,
    authLoading,
    authUserEmail,
    isSupabaseAuthEnabled: isSupabaseConfigured,

    themePreference,
    resolvedTheme,
    setThemePreference,
    toggleTheme,

    route,
    navigate,
    timelineSpanWeeks,
    setTimelineSpanWeeks,
    timelineCustomRange,
    setTimelineCustomRange,
    timelineOwnerFilter,
    setTimelineOwnerFilter,
    taskFilters,
    setTaskFilters,
    openTasksWithFilter,

    selectedTaskId,
    openTaskPanel: setSelectedTaskId,
    closeTaskPanel: () => setSelectedTaskId(null),

    taskModalState,
    openNewTaskModal: (defaults) =>
      setTaskModalState({
        open: true,
        defaultProjectId: defaults?.projectId,
        defaultStatus: defaults?.status,
      }),
    openEditTaskModal: (task) => setTaskModalState({ open: true, task }),
    closeTaskModal: () => setTaskModalState({ open: false }),

    projectModalState,
    openNewProjectModal: () => setProjectModalState({ open: true }),
    openEditProjectModal: (project) => setProjectModalState({ open: true, project }),
    closeProjectModal: () => setProjectModalState({ open: false }),

    isTeamModalOpen,
    teamModalEditPersonId,
    setTeamModalOpen,

    profileModalPersonId,
    openProfileModal,
    closeProfileModal,

    isCommandOpen,
    setCommandOpen,

    isMobileNavOpen,
    setMobileNavOpen,

    toast,
    dismissToast,
    undoLastAction,

    confirmDialog,
    requestConfirm,
    resolveConfirm,

    signIn,
    signUp,
    signOut,
    switchCurrentUser,
    updateWorkspace,
    toggleRoleMenuPermission,
    resetRolePermissions,

    rescheduleTask,
    setTaskStatus,
    setTaskPriority,
    toggleTaskAssignee,
    saveTask,
    duplicateTask,
    deleteTask,
    deleteTasks,

    toggleChecklistItem,
    addChecklistItem,
    removeChecklistItem,
    addTaskComment,

    saveProject,
    toggleProjectMember,
    deleteProject,

    addProjectDocument,
    removeProjectDocument,

    savePerson,
    removePerson,

    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    clearAllNotifications,
    addNotification,

    resetDemoData,
    importWorkspaceJson,
    exportWorkspaceJson,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
