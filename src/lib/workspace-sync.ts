import type { RolePermissionsMap } from './permissions';
import { supabase } from './supabase';
import type {
  NotificationItem,
  Person,
  Project,
  ProjectDocument,
  Task,
  Workspace,
} from './types';

export interface RemoteWorkspacePayload {
  workspace: Workspace;
  people: Person[];
  projects: Project[];
  tasks: Task[];
  documents: ProjectDocument[];
  rolePermissions: RolePermissionsMap;
  notifications: NotificationItem[];
}

interface WorkspaceStateRow {
  id: string;
  workspace: Workspace;
  people: Person[];
  projects: Project[];
  tasks: Task[];
  documents: ProjectDocument[];
  role_permissions: RolePermissionsMap;
  notifications: NotificationItem[];
  updated_at: string;
}

const WORKSPACE_ROW_ID = 'default';

export async function fetchWorkspaceFromSupabase(): Promise<{
  data: RemoteWorkspacePayload | null;
  error: string | null;
}> {
  if (!supabase) return { data: null, error: 'Supabase not configured' };

  const { data, error } = await supabase
    .from('workspace_state')
    .select('id, workspace, people, projects, tasks, documents, role_permissions, notifications, updated_at')
    .eq('id', WORKSPACE_ROW_ID)
    .maybeSingle<WorkspaceStateRow>();

  if (error) {
    return { data: null, error: error.message };
  }

  if (!data) {
    return { data: null, error: null };
  }

  return {
    data: {
      workspace: data.workspace,
      people: Array.isArray(data.people) ? data.people : [],
      projects: Array.isArray(data.projects) ? data.projects : [],
      tasks: Array.isArray(data.tasks) ? data.tasks : [],
      documents: Array.isArray(data.documents) ? data.documents : [],
      rolePermissions: data.role_permissions ?? {},
      notifications: Array.isArray(data.notifications) ? data.notifications : [],
    },
    error: null,
  };
}

export async function saveWorkspaceToSupabase(
  payload: RemoteWorkspacePayload
): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase not configured' };

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.from('workspace_state').upsert(
    {
      id: WORKSPACE_ROW_ID,
      workspace: payload.workspace,
      people: payload.people,
      projects: payload.projects,
      tasks: payload.tasks,
      documents: payload.documents,
      role_permissions: payload.rolePermissions,
      notifications: payload.notifications,
      updated_at: new Date().toISOString(),
      updated_by: user?.id ?? null,
    },
    { onConflict: 'id' }
  );

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export function subscribeWorkspaceChanges(
  onRemoteUpdate: (payload: RemoteWorkspacePayload) => void
): () => void {
  if (!supabase) return () => {};

  const channel = supabase
    .channel('workspace-state-sync')
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'workspace_state',
        filter: `id=eq.${WORKSPACE_ROW_ID}`,
      },
      (change) => {
        const row = change.new as WorkspaceStateRow | undefined;
        if (!row || !row.workspace) return;
        onRemoteUpdate({
          workspace: row.workspace,
          people: Array.isArray(row.people) ? row.people : [],
          projects: Array.isArray(row.projects) ? row.projects : [],
          tasks: Array.isArray(row.tasks) ? row.tasks : [],
          documents: Array.isArray(row.documents) ? row.documents : [],
          rolePermissions: row.role_permissions ?? {},
          notifications: Array.isArray(row.notifications) ? row.notifications : [],
        });
      }
    )
    .subscribe();

  return () => {
    void supabase?.removeChannel(channel);
  };
}
