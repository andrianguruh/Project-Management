import { useEffect, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import Lenis from 'lenis';
import { CommandPalette } from './components/command-palette';
import { ConfirmDialog } from './components/confirm-dialog';
import { ProfileModal } from './components/profile-modal';
import { ProjectModal } from './components/project-modal';
import { NavigationRail } from './components/rail';
import { SignInView } from './components/signin';
import { TaskModal } from './components/task-modal';
import { TaskDetailPanel } from './components/task-panel';
import { TeamModal } from './components/team-modal';
import { UndoToastBanner } from './components/toast';
import { TopBar } from './components/topbar';
import { canAccessPage } from './lib/permissions';
import { StoreProvider, useStore } from './lib/store';
import { DocsPage } from './pages/docs';
import { ProjectDetailPage } from './pages/project';
import { ProjectsPage } from './pages/projects';
import { SettingsPage } from './pages/settings';
import { TasksPage } from './pages/tasks';
import { TeamPage } from './pages/team';
import { TimelinePage } from './pages/timeline';

function ProtectedRoute({
  page,
  children,
}: {
  page: Parameters<typeof canAccessPage>[1];
  children: React.ReactNode;
}) {
  const { currentUser, rolePermissions } = useStore();
  if (!canAccessPage(currentUser, page, rolePermissions)) {
    return null;
  }
  return <>{children}</>;
}

function WorkspaceShell() {
  const { isSignedIn, authLoading, route } = useStore();
  const pageContainerRef = useRef<HTMLDivElement | null>(null);

  // Initialize Lenis smooth scroll synced with GSAP ticker
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      prevent: (node) => Boolean(node.closest('dialog, [data-lenis-prevent]')),
    });

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
    };
  }, []);

  useLayoutEffect(() => {
    const el = pageContainerRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.32, ease: 'power3.out', clearProps: 'transform,opacity' }
      );
    }, el);

    return () => ctx.revert();
  }, [route.page, route.projectId]);

  if (authLoading) {
    return (
      <div className="signin-backdrop min-h-dvh flex items-center justify-center text-[#F3F3F1]">
        <div className="flex items-center gap-3 px-5 py-3 rounded-full bg-[#17181E]/90 border border-white/10 text-[13.5px] font-bold">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
          <span>Checking session...</span>
        </div>
      </div>
    );
  }

  if (!isSignedIn) {
    return <SignInView />;
  }

  return (
    <div className="app-backdrop flex min-h-dvh">
      <NavigationRail />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar />

        <main className="flex-1 px-4 sm:px-7 pt-4 pb-12 max-w-[1440px] w-full mx-auto">
          <div ref={pageContainerRef} key={`${route.page}-${route.projectId ?? ''}`}>
            {route.page === 'timeline' && (
              <ProtectedRoute page="timeline">
                <TimelinePage />
              </ProtectedRoute>
            )}
            {route.page === 'projects' && (
              <ProtectedRoute page="projects">
                <ProjectsPage />
              </ProtectedRoute>
            )}
            {route.page === 'project' && (
              <ProtectedRoute page="project">
                <ProjectDetailPage />
              </ProtectedRoute>
            )}
            {route.page === 'docs' && (
              <ProtectedRoute page="docs">
                <DocsPage />
              </ProtectedRoute>
            )}
            {route.page === 'tasks' && (
              <ProtectedRoute page="tasks">
                <TasksPage />
              </ProtectedRoute>
            )}
            {route.page === 'team' && (
              <ProtectedRoute page="team">
                <TeamPage />
              </ProtectedRoute>
            )}
            {route.page === 'settings' && (
              <ProtectedRoute page="settings">
                <SettingsPage />
              </ProtectedRoute>
            )}
          </div>
        </main>
      </div>

      {/* Shared Overlays & Modals */}
      <TaskDetailPanel />
      <TaskModal />
      <ProjectModal />
      <TeamModal />
      <ProfileModal />
      <CommandPalette />
      <UndoToastBanner />
      <ConfirmDialog />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <WorkspaceShell />
    </StoreProvider>
  );
}
