import type { PageName, Person } from './types';

export type SidebarMenuId = 'timeline' | 'projects' | 'docs' | 'tasks' | 'team' | 'settings';

export const SIDEBAR_MENUS: { id: SidebarMenuId; label: string }[] = [
  { id: 'timeline', label: 'Dashboard' },
  { id: 'projects', label: 'Projects' },
  { id: 'docs', label: 'Docs' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'team', label: 'Team' },
  { id: 'settings', label: 'Settings' },
];

export type RoleMenuPermissions = Record<SidebarMenuId, boolean>;
export type RolePermissionsMap = Record<string, RoleMenuPermissions>;

const ADMIN_ROLES = new Set(['head', 'lead', 'project manager']);

export function isAdminRole(role: string): boolean {
  return ADMIN_ROLES.has(role.trim().toLowerCase());
}

export function getDefaultPermissionsForRole(role: string): RoleMenuPermissions {
  const admin = isAdminRole(role);
  return {
    timeline: true,
    projects: true,
    docs: true,
    tasks: true,
    team: true,
    settings: admin,
  };
}

export function canAccessMenu(
  person: Pick<Person, 'role'>,
  menuId: SidebarMenuId,
  customMap?: RolePermissionsMap
): boolean {
  // Hard business rule: only Head, Lead, Project Manager can access Settings
  if (menuId === 'settings' && !isAdminRole(person.role)) {
    return false;
  }
  const roleKey = person.role.trim();
  const custom = customMap?.[roleKey];
  if (custom && typeof custom[menuId] === 'boolean') {
    return custom[menuId];
  }
  return getDefaultPermissionsForRole(person.role)[menuId];
}

export function canAccessPage(
  person: Pick<Person, 'role'>,
  page: PageName,
  customMap?: RolePermissionsMap
): boolean {
  if (page === 'project') {
    return canAccessMenu(person, 'projects', customMap);
  }
  return canAccessMenu(person, page, customMap);
}

export function canManageOtherProfiles(person: Pick<Person, 'role'>): boolean {
  return isAdminRole(person.role);
}

export function getFirstAllowedPage(
  person: Pick<Person, 'role'>,
  customMap?: RolePermissionsMap
): PageName {
  const order: SidebarMenuId[] = ['timeline', 'projects', 'tasks', 'team', 'docs', 'settings'];
  for (const menu of order) {
    if (canAccessMenu(person, menu, customMap)) {
      return menu;
    }
  }
  return 'timeline';
}
