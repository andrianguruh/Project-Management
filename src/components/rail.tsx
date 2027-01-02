import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { motion } from 'motion/react';
import {
  CalendarRange,
  Check,
  ChevronDown,
  ChevronsUpDown,
  FileText,
  FolderKanban,
  HelpCircle,
  ListChecks,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { getNextToShipProject, getProjectStats } from '../lib/capacity';
import { formatShortDate } from '../lib/dates';
import { canAccessMenu, type SidebarMenuId } from '../lib/permissions';
import { useStore } from '../lib/store';
import { useOrderedIds } from '../lib/use-ordered-ids';
import type { PageName } from '../lib/types';
import { Avatar, BrandLogo, ProjectDot } from './shared';
import { NavTooltip } from './nav-tooltip';
import { SlidingPill, useSlidingIndicator } from './sliding-indicator';

const RAIL_WIDTH_KEY = 'pmd_rail_width_v1';
const RAIL_COLLAPSED_KEY = 'pmd_rail_collapsed_v1';
const DEFAULT_WIDTH = 300;
const MIN_WIDTH = 216;
const MAX_WIDTH = 460;
const COLLAPSED_WIDTH = 76;

const NAV_ITEMS: {
  id: PageName;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'timeline',
    label: 'Dashboard',
    description: 'Ringkasan proyek, jadwal kalender tugas & beban mingguan tim',
    icon: CalendarRange,
  },
  {
    id: 'projects',
    label: 'Projects',
    description: 'Daftar proyek aktif, progres, klien & anggota tim',
    icon: FolderKanban,
  },
  {
    id: 'tasks',
    label: 'Tasks',
    description: 'Kelola tugas dalam tampilan List & papan Kanban',
    icon: ListChecks,
  },
  {
    id: 'team',
    label: 'Team',
    description: 'Kapasitas harian, heatmap beban kerja & profil tim',
    icon: Users,
  },
  {
    id: 'settings',
    label: 'Settings',
    description: 'Pengaturan workspace, akun user & hak akses role',
    icon: Settings,
  },
];

function RailContent({
  collapsed = false,
  onToggleCollapse,
  onCloseMobile,
}: {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onCloseMobile?: () => void;
}) {
  const {
    today,
    workspace,
    people,
    projects,
    tasks,
    currentUser,
    rolePermissions,
    route,
    navigate,
    openNewProjectModal,
    openProfileModal,
    switchCurrentUser,
    signOut,
  } = useStore();

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [projectsDropdownOpen, setProjectsDropdownOpen] = useState(route.page === 'docs');
  const [hoveredNavId, setHoveredNavId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const docsDropdownRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const el = docsDropdownRef.current;
    if (!el || !projectsDropdownOpen) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, y: -6 },
        { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out', clearProps: 'transform,opacity' }
      );
    }, el);
    return () => ctx.revert();
  }, [projectsDropdownOpen]);

  useEffect(() => {
    if (route.page === 'docs') {
      setProjectsDropdownOpen(true);
    }
  }, [route.page]);

  useEffect(() => {
    if (!userMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [userMenuOpen]);

  const allowedNavItems = NAV_ITEMS.filter((item) =>
    canAccessMenu(currentUser, item.id as SidebarMenuId, rolePermissions)
  );
  const navOrder = useOrderedIds(
    'sidebar_nav',
    allowedNavItems.map((i) => i.id)
  );
  const orderedNavItems = navOrder.orderedIds
    .map((id) => allowedNavItems.find((i) => i.id === id))
    .filter((i): i is NonNullable<typeof i> => Boolean(i));

  const projectOrder = useOrderedIds(
    'sidebar_projects',
    projects.map((p) => p.id)
  );
  const orderedProjects = projectOrder.orderedIds
    .map((id) => projects.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const nextShip = getNextToShipProject(projects, tasks, today);

  // SVG circular progress math
  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = nextShip
    ? circumference - (nextShip.progressPct / 100) * circumference
    : circumference;

  const navIndicator = useSlidingIndicator([
    route.page,
    collapsed,
    projectsDropdownOpen,
    navOrder.orderedIds.join(','),
  ]);
  const projIndicator = useSlidingIndicator([
    route.page,
    route.projectId,
    collapsed,
    projectOrder.orderedIds.join(','),
  ]);

  return (
    <div
      className={`flex flex-col h-full select-none ${
        collapsed ? 'p-2.5 items-center' : 'p-3.5'
      }`}
    >
      {/* Brand Header */}
      {collapsed ? (
        <div className="flex flex-col items-center gap-2 pt-1 pb-3 w-full">
          <button
            type="button"
            onClick={() => navigate('timeline')}
            title={`${workspace.productName} — ${workspace.name}`}
            className="rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 cursor-pointer"
          >
            <BrandLogo size={36} logoUrl={workspace.logoUrl} />
          </button>
          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Lebarkan sidebar"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors hover:bg-[var(--bg-rail-hover)] cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}
        </div>
      ) : (
        <div className="flex items-start justify-between px-2 pt-1 pb-4 gap-2">
          <button
            type="button"
            onClick={() => {
              navigate('timeline');
              onCloseMobile?.();
            }}
            className="flex items-center gap-2.5 text-left rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 min-w-0 cursor-pointer"
          >
            <BrandLogo size={34} logoUrl={workspace.logoUrl} />
            <div className="leading-snug min-w-0">
              <div
                className="text-[13.5px] font-extrabold tracking-tight leading-tight break-words"
                style={{ color: 'var(--text-primary)' }}
              >
                {workspace.productName}
              </div>
              <div
                className="text-[11.5px] font-medium break-words mt-0.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                {workspace.name}
              </div>
            </div>
          </button>

          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              title="Kecilkan sidebar (atau tarik tepi kanan untuk atur lebar)"
              className="w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0 mt-0.5 transition-colors hover:bg-[var(--bg-rail-hover)] cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="p-1.5 rounded-full hover:opacity-80 shrink-0"
              style={{ color: 'var(--text-secondary)' }}
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      )}

      {/* Main Navigation (Draggable) */}
      <nav data-tour="sidebar-nav" aria-label="Main navigation" className="w-full">
        <div ref={navIndicator.containerRef} className="relative space-y-1 w-full">
          <SlidingPill rect={navIndicator.rect} ready={navIndicator.ready} className="rounded-full shadow-xs" />
          {orderedNavItems.map((item) => {
          const Icon = item.icon;
          const isProjectsItem = item.id === 'projects';
          const isActive =
            route.page === item.id ||
            (isProjectsItem && route.page === 'project');
          const hasDocsAccess =
            isProjectsItem &&
            !collapsed &&
            canAccessMenu(currentUser, 'docs', rolePermissions);
          const showDocsSubmenu = hasDocsAccess && projectsDropdownOpen;
          const isNavDragging = navOrder.draggingId === item.id;
          const isNavOver = navOrder.overId === item.id && navOrder.draggingId !== item.id;
          return (
            <div
              key={item.id}
              data-tour={item.id === 'projects' ? 'nav-projects' : undefined}
              {...navOrder.getDragProps(item.id)}
              className={`rounded-2xl transition-all ${
                isNavDragging ? 'opacity-50 scale-[0.98]' : ''
              } ${isNavOver ? 'ring-2 ring-[#639EFF]' : ''}`}
            >
              {collapsed ? (
                <NavTooltip title={item.label} description={item.description}>
                  <motion.button
                    type="button"
                    aria-label={item.label}
                    onMouseEnter={() => setHoveredNavId(item.id)}
                    onMouseLeave={() => setHoveredNavId(null)}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                    onClick={() => {
                      navigate(item.id);
                      onCloseMobile?.();
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    data-sliding-active={isActive ? 'true' : undefined}
                    style={
                      isActive
                        ? { color: 'var(--text-pill-active)' }
                        : { color: 'var(--text-secondary)' }
                    }
                    className={`relative z-10 w-full flex items-center justify-center h-10 px-0 rounded-full text-[14px] font-semibold transition-colors duration-200 cursor-pointer ${
                      isActive
                        ? ''
                        : 'hover:bg-[var(--bg-rail-hover)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <motion.span
                      className="inline-flex shrink-0"
                      animate={
                        hoveredNavId === item.id
                          ? item.id === 'settings'
                            ? { rotate: 90, scale: 1.1 }
                            : item.id === 'timeline'
                              ? { scale: 1.16, rotate: -6 }
                              : item.id === 'projects'
                                ? { y: -1.5, scale: 1.14 }
                                : item.id === 'tasks'
                                  ? { scale: 1.16, rotate: 5 }
                                  : { scale: 1.15, y: -1 }
                          : { rotate: 0, scale: 1, y: 0 }
                      }
                      transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                    >
                      <Icon className="w-[17px] h-[17px]" />
                    </motion.span>
                  </motion.button>
                </NavTooltip>
              ) : (
                <div className="relative flex items-center w-full group/nav">
                  <motion.button
                    type="button"
                    aria-label={item.label}
                    onMouseEnter={() => setHoveredNavId(item.id)}
                    onMouseLeave={() => setHoveredNavId(null)}
                    whileHover={isActive ? undefined : { x: 2 }}
                    whileTap={{ scale: 0.98 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                    onClick={() => {
                      navigate(item.id);
                      onCloseMobile?.();
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    data-sliding-active={isActive ? 'true' : undefined}
                    style={
                      isActive
                        ? { color: 'var(--text-pill-active)' }
                        : { color: 'var(--text-secondary)' }
                    }
                    className={`relative z-10 w-full flex items-center gap-3 pl-4 py-2.5 rounded-full text-[14px] font-semibold transition-colors duration-200 cursor-pointer ${
                      hasDocsAccess ? 'pr-16' : 'pr-10'
                    } ${
                      isActive
                        ? ''
                        : 'hover:bg-[var(--bg-rail-hover)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <motion.span
                      className="inline-flex shrink-0"
                      animate={
                        hoveredNavId === item.id
                          ? item.id === 'settings'
                            ? { rotate: 90, scale: 1.1 }
                            : item.id === 'timeline'
                              ? { scale: 1.16, rotate: -6 }
                              : item.id === 'projects'
                                ? { y: -1.5, scale: 1.14 }
                                : item.id === 'tasks'
                                  ? { scale: 1.16, rotate: 5 }
                                  : { scale: 1.15, y: -1 }
                          : { rotate: 0, scale: 1, y: 0 }
                      }
                      transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                    >
                      <Icon className="w-[17px] h-[17px]" />
                    </motion.span>
                    <span>{item.label}</span>
                  </motion.button>

                  <div className="absolute right-2 z-20 flex items-center gap-0.5">
                    <NavTooltip inline title={item.label} description={item.description}>
                      <span
                        tabIndex={0}
                        aria-label={`Info ${item.label}`}
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          color: isActive ? 'var(--text-pill-active)' : 'var(--text-muted)',
                        }}
                        className="w-6 h-6 rounded-full inline-flex items-center justify-center opacity-50 hover:opacity-100 transition-opacity cursor-help"
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                      </span>
                    </NavTooltip>

                    {hasDocsAccess && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setProjectsDropdownOpen((v) => !v);
                        }}
                        aria-label={projectsDropdownOpen ? 'Hide Docs submenu' : 'Show Docs submenu'}
                        aria-expanded={projectsDropdownOpen}
                        style={{
                          color: isActive ? 'var(--text-pill-active)' : 'var(--text-secondary)',
                        }}
                        className="w-6 h-6 rounded-full inline-flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform duration-200 ${
                            projectsDropdownOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Docs submenu nested under Projects dropdown */}
              {showDocsSubmenu && (
                <div ref={docsDropdownRef} className="pl-5 pt-0.5">
                  <div className="relative flex items-center w-full">
                    <motion.button
                      type="button"
                      onMouseEnter={() => setHoveredNavId('docs')}
                      onMouseLeave={() => setHoveredNavId(null)}
                      whileHover={route.page === 'docs' ? undefined : { x: 2 }}
                      whileTap={{ scale: 0.98 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                      onClick={() => {
                        navigate('docs', route.projectId ?? projects[0]?.id);
                        onCloseMobile?.();
                      }}
                      aria-current={route.page === 'docs' ? 'page' : undefined}
                      data-sliding-active={route.page === 'docs' ? 'true' : undefined}
                      style={
                        route.page === 'docs'
                          ? { color: 'var(--text-pill-active)' }
                          : { color: 'var(--text-secondary)' }
                      }
                      className={`relative z-10 w-full flex items-center gap-2.5 pl-4 pr-9 py-2 rounded-full text-[13px] font-semibold transition-colors duration-200 cursor-pointer ${
                        route.page === 'docs'
                          ? ''
                          : 'hover:bg-[var(--bg-rail-hover)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <motion.span
                        className="inline-flex shrink-0"
                        animate={
                          hoveredNavId === 'docs'
                            ? { rotate: -8, scale: 1.15 }
                            : { rotate: 0, scale: 1 }
                        }
                        transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                      >
                        <FileText className="w-3.5 h-3.5" />
                      </motion.span>
                      <span>Docs</span>
                    </motion.button>

                    <div className="absolute right-2 z-20 flex items-center">
                      <NavTooltip
                        inline
                        title="Docs"
                        description="Upload & kelola dokumen proyek (Brief, SOW, PRD, UAT, dll.)"
                      >
                        <span
                          tabIndex={0}
                          aria-label="Info Docs"
                          onClick={(e) => e.stopPropagation()}
                          style={{
                            color:
                              route.page === 'docs'
                                ? 'var(--text-pill-active)'
                                : 'var(--text-muted)',
                          }}
                          className="w-6 h-6 rounded-full inline-flex items-center justify-center opacity-50 hover:opacity-100 transition-opacity cursor-help"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                        </span>
                      </NavTooltip>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        </div>
      </nav>

      <div
        className="my-3.5 border-t w-full"
        style={{ borderColor: 'var(--border-subtle)' }}
      />

      {/* Projects Quick List */}
      <div data-tour="sidebar-projects" className="flex-1 overflow-y-auto min-h-0 w-full pr-0.5">
        {collapsed ? (
          <div className="flex flex-col items-center gap-1.5">
            <button
              type="button"
              onClick={openNewProjectModal}
              aria-label="New project"
              title="New project"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors hover:bg-[var(--bg-rail-hover)] cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Plus className="w-4 h-4" />
            </button>

            {orderedProjects.map((proj) => {
              const stats = getProjectStats(proj, tasks, today);
              const isSelected = route.page === 'project' && route.projectId === proj.id;
              const isDragging = projectOrder.draggingId === proj.id;
              const isOver = projectOrder.overId === proj.id && projectOrder.draggingId !== proj.id;
              return (
                <button
                  key={proj.id}
                  type="button"
                  {...projectOrder.getDragProps(proj.id)}
                  title={`${proj.name}${stats.lateCount > 0 ? ` (${stats.lateCount} late)` : ''} · Drag to reorder`}
                  aria-label={proj.name}
                  onClick={() => navigate('project', proj.id)}
                  style={
                    isSelected
                      ? {
                          backgroundColor: 'var(--bg-rail-hover)',
                          boxShadow: 'inset 0 0 0 1.5px var(--border-strong)',
                        }
                      : undefined
                  }
                  className={`relative w-9 h-9 rounded-full inline-flex items-center justify-center transition-all hover:bg-[var(--bg-rail-hover)] cursor-grab active:cursor-grabbing ${
                    isDragging ? 'opacity-50 scale-95' : ''
                  } ${isOver ? 'ring-2 ring-[#639EFF]' : ''}`}
                >
                  {proj.logoUrl ? (
                    <img
                      src={proj.logoUrl}
                      alt={proj.name}
                      className="w-6 h-6 rounded-lg object-cover shrink-0"
                    />
                  ) : (
                    <span
                      className="w-6 h-6 rounded-lg inline-flex items-center justify-center text-[10px] font-extrabold uppercase shrink-0"
                      style={{
                        backgroundColor: `var(--proj-${proj.color}-soft)`,
                        color: `var(--proj-${proj.color}-text)`,
                        border: `1px solid var(--proj-${proj.color}-solid)`,
                      }}
                    >
                      {(proj.name.trim()[0] ?? 'P').toUpperCase()}
                    </span>
                  )}
                  {stats.lateCount > 0 && (
                    <span
                      className="absolute top-1 right-1 w-2 h-2 rounded-full"
                      style={{ backgroundColor: 'var(--danger-solid)' }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between px-3 mb-2">
              <span
                className="text-[12px] font-bold tracking-tight"
                style={{ color: 'var(--text-secondary)' }}
              >
                Projects
              </span>
              <button
                type="button"
                onClick={() => {
                  openNewProjectModal();
                  onCloseMobile?.();
                }}
                aria-label="New project"
                title="New project"
                className="w-6 h-6 rounded-full inline-flex items-center justify-center transition-colors hover:bg-[var(--bg-rail-hover)] cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <div ref={projIndicator.containerRef} className="relative space-y-1">
              <SlidingPill
                rect={projIndicator.rect}
                ready={projIndicator.ready}
                className="rounded-2xl"
                style={{
                  backgroundColor: 'var(--bg-rail-hover)',
                  boxShadow: 'inset 0 0 0 1px var(--border-strong)',
                }}
              />
              {orderedProjects.map((proj) => {
                const stats = getProjectStats(proj, tasks, today);
                const isProjDragging = projectOrder.draggingId === proj.id;
                const isProjOver =
                  projectOrder.overId === proj.id && projectOrder.draggingId !== proj.id;
                const isSelected =
                  route.page === 'project' && route.projectId === proj.id;
                return (
                  <button
                    key={proj.id}
                    type="button"
                    data-sliding-active={isSelected ? 'true' : undefined}
                    {...projectOrder.getDragProps(proj.id)}
                    title={`${proj.name} · Drag to reorder`}
                    onClick={() => {
                      navigate('project', proj.id);
                      onCloseMobile?.();
                    }}
                    style={{ color: 'var(--text-primary)' }}
                    className={`relative z-10 w-full flex items-center justify-between gap-2 px-3 py-2 rounded-2xl text-[13px] font-semibold transition-all text-left cursor-grab active:cursor-grabbing ${
                      isProjDragging ? 'opacity-50 scale-[0.98]' : ''
                    } ${isProjOver ? 'ring-2 ring-[#639EFF]' : ''}`}
                  >
                    <span className="flex items-start gap-2.5 min-w-0">
                      {proj.logoUrl ? (
                        <img
                          src={proj.logoUrl}
                          alt={proj.name}
                          className="w-5 h-5 rounded-md object-cover mt-0.5 shrink-0"
                        />
                      ) : (
                        <span className="mt-1.5 shrink-0">
                          <ProjectDot color={proj.color} size={8} />
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className="block leading-snug font-extrabold break-words">
                          {proj.name}
                        </span>
                        <span
                          className="block text-[11.5px] font-medium truncate mt-0.5"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {proj.client}
                        </span>
                      </span>
                    </span>
                    {stats.lateCount > 0 && (
                      <span
                        className="inline-flex items-center justify-center min-w-[19px] h-[19px] px-1.5 rounded-full text-[11px] font-bold tabular-nums shrink-0"
                        style={{
                          backgroundColor: 'var(--danger-bg)',
                          color: 'var(--danger-text)',
                        }}
                      >
                        {stats.lateCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Next to Ship Card */}
      {nextShip && (
        <button
          type="button"
          title={`Next to ship: ${nextShip.project.name} (${formatShortDate(nextShip.project.shipDate)})`}
          onClick={() => {
            navigate('project', nextShip.project.id);
            onCloseMobile?.();
          }}
          className={`mt-3 w-full flex items-center rounded-[18px] text-left transition-colors hover:opacity-95 cursor-pointer ${
            collapsed ? 'justify-center p-2' : 'gap-3 p-3'
          }`}
          style={{
            backgroundColor: 'var(--bg-surface-subtle)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
            <svg width="40" height="40" viewBox="0 0 40 40" className="-rotate-90">
              <circle
                cx="20"
                cy="20"
                r={radius}
                fill="none"
                stroke="var(--border-strong)"
                strokeWidth="3"
              />
              <circle
                cx="20"
                cy="20"
                r={radius}
                fill="none"
                stroke="var(--text-primary)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <span className="absolute text-[10px] font-extrabold tabular-nums">
              {nextShip.progressPct}%
            </span>
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div
                className="text-[11px] font-semibold"
                style={{ color: 'var(--text-secondary)' }}
              >
                Next to ship
              </div>
              <div
                className="text-[13px] font-bold leading-snug break-words"
                style={{ color: 'var(--text-primary)' }}
              >
                {nextShip.project.name}
              </div>
              <div
                className="text-[11.5px] tabular-nums mt-0.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                {formatShortDate(nextShip.project.shipDate)} ·{' '}
                {nextShip.daysUntilShip >= 0
                  ? `${nextShip.daysUntilShip} days left`
                  : `${Math.abs(nextShip.daysUntilShip)}d overdue`}
              </div>
            </div>
          )}
        </button>
      )}

      {/* User Switcher Footer */}
      <div ref={menuRef} data-tour="sidebar-profile" className="relative mt-2.5 pt-1 w-full">
        {userMenuOpen && (
          <div
            className={`absolute bottom-full mb-2 p-1.5 rounded-[18px] z-40 animate-modal ${
              collapsed ? 'left-0 w-[230px]' : 'left-0 right-0'
            }`}
            style={{
              backgroundColor: 'var(--bg-surface-elevated)',
              border: '1px solid var(--border-subtle)',
              boxShadow: 'var(--shadow-overlay)',
            }}
          >
            <button
              type="button"
              onClick={() => {
                setUserMenuOpen(false);
                openProfileModal(currentUser.id);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-[13px] font-bold transition-colors hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
            >
              <UserCog className="w-3.5 h-3.5" />
              <span>Edit my profile</span>
            </button>
            <div className="my-1 border-t" style={{ borderColor: 'var(--border-subtle)' }} />
            <div
              className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              Switch perspective
            </div>
            <div className="max-h-52 overflow-y-auto space-y-0.5">
              {people.map((person) => {
                const active = person.id === currentUser.id;
                return (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => {
                      switchCurrentUser(person.id);
                      setUserMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-left text-[13px] transition-colors hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Avatar person={person} size="sm" />
                      <span className="truncate font-semibold">{person.name}</span>
                    </span>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
            <div className="my-1 border-t" style={{ borderColor: 'var(--border-subtle)' }} />
            <button
              type="button"
              onClick={() => {
                setUserMenuOpen(false);
                signOut();
              }}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-[13px] font-semibold transition-colors hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
              style={{ color: 'var(--danger-text)' }}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        )}

        <button
          type="button"
          title={collapsed ? `${currentUser.name} (${currentUser.role})` : undefined}
          onClick={() => setUserMenuOpen((v) => !v)}
          className={`w-full flex items-center rounded-2xl transition-colors hover:bg-[var(--bg-rail-hover)] text-left cursor-pointer ${
            collapsed ? 'justify-center py-1.5 px-0' : 'justify-between gap-2.5 px-2.5 py-2'
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <Avatar person={currentUser} size="lg" />
            {!collapsed && (
              <span className="min-w-0">
                <span
                  className="block text-[13.5px] font-bold break-words leading-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {currentUser.name}
                </span>
                <span
                  className="block text-[12px] break-words leading-snug"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {currentUser.role}
                </span>
              </span>
            )}
          </span>
          {!collapsed && (
            <ChevronsUpDown
              className="w-4 h-4 shrink-0"
              style={{ color: 'var(--text-muted)' }}
            />
          )}
        </button>
      </div>
    </div>
  );
}

export function NavigationRail() {
  const { isMobileNavOpen, setMobileNavOpen } = useStore();
  const mobileDialogRef = useRef<HTMLDialogElement | null>(null);

  const [railWidth, setRailWidth] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(RAIL_WIDTH_KEY));
      if (Number.isFinite(saved) && saved >= MIN_WIDTH && saved <= MAX_WIDTH) {
        return saved;
      }
    } catch {
      // ignore
    }
    return DEFAULT_WIDTH;
  });

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(RAIL_COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [isResizing, setIsResizing] = useState(false);
  const dragOriginRef = useRef<{ startX: number; startWidth: number } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(RAIL_WIDTH_KEY, String(railWidth));
    } catch {
      // ignore
    }
  }, [railWidth]);

  useEffect(() => {
    try {
      localStorage.setItem(RAIL_COLLAPSED_KEY, String(collapsed));
    } catch {
      // ignore
    }
  }, [collapsed]);

  useEffect(() => {
    const dialog = mobileDialogRef.current;
    if (!dialog) return;
    if (isMobileNavOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isMobileNavOpen]);

  const handleResizePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      const initialW = collapsed ? COLLAPSED_WIDTH : railWidth;
      dragOriginRef.current = { startX: e.clientX, startWidth: initialW };
      setIsResizing(true);
    },
    [collapsed, railWidth]
  );

  const handleResizePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragOriginRef.current) return;
      const delta = e.clientX - dragOriginRef.current.startX;
      const proposed = dragOriginRef.current.startWidth + delta;

      if (proposed < 145) {
        setCollapsed(true);
      } else {
        setCollapsed(false);
        const clamped = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, Math.round(proposed)));
        setRailWidth(clamped);
      }
    },
    []
  );

  const handleResizePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      dragOriginRef.current = null;
      setIsResizing(false);
    },
    []
  );

  const handleDoubleClickHandle = () => {
    if (collapsed) {
      setCollapsed(false);
      setRailWidth(DEFAULT_WIDTH);
    } else if (railWidth < 360) {
      setRailWidth(380);
    } else {
      setRailWidth(DEFAULT_WIDTH);
    }
  };

  const renderedWidth = collapsed ? COLLAPSED_WIDTH : railWidth;

  return (
    <>
      {/* Desktop Floating Left Sidebar (Resizable & Collapsible) */}
      <aside
        aria-label="Workspace sidebar"
        style={{
          width: renderedWidth,
          backgroundColor: 'var(--bg-rail)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
          transition: isResizing ? 'none' : 'width 180ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="group/rail relative hidden lg:block shrink-0 ml-3 my-3 rounded-[24px] sticky top-3 h-[calc(100dvh-24px)]"
      >
        <RailContent
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((c) => !c)}
        />

        {/* Drag-to-Resize Handle on Right Edge */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Tarik untuk melebarkan atau mengecilkan sidebar"
          title="Tarik ke kiri/kanan untuk ubah lebar sidebar (klik 2x untuk auto-wide)"
          onPointerDown={handleResizePointerDown}
          onPointerMove={handleResizePointerMove}
          onPointerUp={handleResizePointerUp}
          onDoubleClick={handleDoubleClickHandle}
          className="absolute top-4 bottom-4 -right-2 w-3.5 z-30 flex items-center justify-center cursor-col-resize touch-none select-none"
        >
          <span
            style={{
              backgroundColor: isResizing
                ? '#639EFF'
                : 'var(--border-strong)',
            }}
            className={`w-1 rounded-full transition-all ${
              isResizing
                ? 'h-16 opacity-100'
                : 'h-9 opacity-0 group-hover/rail:opacity-80 hover:h-14 hover:!opacity-100'
            }`}
          />
        </div>
      </aside>

      {/* Mobile Modal Navigation Drawer */}
      <dialog
        ref={mobileDialogRef}
        aria-label="Navigation drawer"
        onClose={() => setMobileNavOpen(false)}
        onClick={(e) => {
          if (e.target === mobileDialogRef.current) {
            setMobileNavOpen(false);
          }
        }}
        className="lg:hidden m-0 p-0 h-dvh max-h-none w-full max-w-none bg-transparent border-0 open:block"
      >
        <div
          style={{
            backgroundColor: 'var(--bg-rail)',
            borderRight: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-overlay)',
          }}
          className="w-[300px] max-w-[86vw] h-full rounded-r-[24px]"
        >
          <RailContent onCloseMobile={() => setMobileNavOpen(false)} />
        </div>
      </dialog>
    </>
  );
}
