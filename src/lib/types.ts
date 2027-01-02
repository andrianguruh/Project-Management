export type TaskStatus = 'todo' | 'in_progress' | 'approval' | 'revision' | 'done';
export type TaskPriority = 'high' | 'normal' | 'low';
export type ProjectColor =
  | 'amber'
  | 'orange'
  | 'red'
  | 'pink'
  | 'purple'
  | 'indigo'
  | 'blue'
  | 'cyan'
  | 'teal'
  | 'green';
export type ThemePreference = 'dark' | 'light' | 'system';
export type ResolvedTheme = 'dark' | 'light';

export type PageName =
  | 'timeline'
  | 'projects'
  | 'project'
  | 'docs'
  | 'tasks'
  | 'team'
  | 'settings';

export interface RouteState {
  page: PageName;
  projectId?: string;
}

export interface Workspace {
  name: string;
  productName: string;
  logoUrl?: string;    // Data URL for uploaded workspace/brand logo
  faviconUrl?: string; // Data URL for uploaded browser favicon
  defaultHoursPerDay: number;
  overdueAlerts: boolean;
  overbookedAlerts: boolean;
}

export interface Person {
  id: string;
  name: string;
  firstName: string;
  initials: string;
  username?: string;
  email: string;
  password?: string;
  role: string;
  avatarBg: string;
  avatarText: string;
  avatarUrl?: string; // Data URL for uploaded profile photo
  hoursPerDay: number;
}

export interface Project {
  id: string;
  name: string;
  client: string;
  color: ProjectColor;
  logoUrl?: string; // Data URL for uploaded project logo
  leadId: string;
  memberIds?: string[];
  startDate: string; // YYYY-MM-DD
  shipDate: string;  // YYYY-MM-DD
  description?: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface TaskComment {
  id: string;
  authorId: string;
  body: string;
  createdAt: string; // ISO string
}

export interface Task {
  id: string;
  projectId: string;
  ownerId: string;
  assigneeIds?: string[]; // Additional team members assigned alongside ownerId
  splitEffort?: boolean;  // true (default): hoursPerWeek is split across owner + assignees; false: each books hoursPerWeek
  title: string;
  brief: string;
  status: TaskStatus;
  priority: TaskPriority;
  startDate: string;    // YYYY-MM-DD
  durationDays: number; // >= 1 calendar days
  hoursPerWeek: number; // legacy field kept for compatibility
  effortHours?: number; // total effort hours for this task (e.g. 1.5 = 1j 30m)
  completedAt?: string; // YYYY-MM-DD
  checklist: ChecklistItem[];
  comments: TaskComment[];
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  timeLabel: string;
  createdAt?: string; // ISO timestamp for real-time GMT+7 (WIB) display
  read: boolean;
  kind: 'late' | 'overbooked' | 'comment' | 'schedule';
  taskId?: string;
  projectId?: string;
  targetPage?: PageName;
}

export interface TaskFilterState {
  projectId: string | 'all';
  ownerId: string | 'all';
  lateOnly: boolean;
  dateFrom: string; // '' or YYYY-MM-DD
  dateTo: string;   // '' or YYYY-MM-DD
  groupBy: 'status' | 'project' | 'owner';
  viewMode: 'list' | 'board';
  sortDirection: 'asc' | 'desc';
}

export interface DataSnapshot {
  tasks: Task[];
  projects: Project[];
  people: Person[];
}

export interface ProjectDocument {
  id: string;
  projectId: string;
  docTypeId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  externalUrl?: string;
  uploadedById: string;
  uploadedAt: string; // ISO string
  notes?: string;
}

export interface UndoToast {
  id: string;
  message: string;
  snapshot?: DataSnapshot;
}
