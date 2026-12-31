import { CommandPalette } from './components/command-palette';
import { ProjectModal } from './components/project-modal';
import { NavigationRail } from './components/rail';
import { SignInView } from './components/signin';
import { TaskModal } from './components/task-modal';
import { TaskDetailPanel } from './components/task-panel';
import { TeamModal } from './components/team-modal';
import { UndoToastBanner } from './components/toast';
import { TopBar } from './components/topbar';
import { StoreProvider, useStore } from './lib/store';
import { DocsPage } from './pages/docs';
import { ProjectDetailPage } from './pages/project';
import { ProjectsPage } from './pages/projects';
import { SettingsPage } from './pages/settings';
import { TasksPage } from './pages/tasks';
import { TeamPage } from './pages/team';
import { TimelinePage } from './pages/timeline';

function WorkspaceShell() {
  const { isSignedIn, route } = useStore();

  if (!isSignedIn) {
    return <SignInView />;
  }

  return (
    <div className="app-backdrop flex min-h-dvh">
      <NavigationRail />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar />

        <main className="flex-1 px-4 sm:px-7 pt-4 pb-12 max-w-[1440px] w-full mx-auto">
          {route.page === 'timeline' && <TimelinePage />}
          {route.page === 'projects' && <ProjectsPage />}
          {route.page === 'project' && <ProjectDetailPage />}
          {route.page === 'docs' && <DocsPage />}
          {route.page === 'tasks' && <TasksPage />}
          {route.page === 'team' && <TeamPage />}
          {route.page === 'settings' && <SettingsPage />}
        </main>
      </div>

      {/* Shared Overlays & Modals */}
      <TaskDetailPanel />
      <TaskModal />
      <ProjectModal />
      <TeamModal />
      <CommandPalette />
      <UndoToastBanner />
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
