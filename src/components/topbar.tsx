import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Sun,
  Users,
} from 'lucide-react';
import { useStore } from '../lib/store';

export function TopBar() {
  const {
    notifications,
    resolvedTheme,
    toggleTheme,
    openNewTaskModal,
    setCommandOpen,
    setMobileNavOpen,
    markNotificationRead,
    markAllNotificationsRead,
    openTaskPanel,
    navigate,
  } = useStore();

  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!notifOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, [notifOpen]);

  return (
    <header className="flex items-center justify-between gap-3 px-4 sm:px-7 pt-3.5 pb-1">
      <div className="flex items-center gap-2.5 flex-1 min-w-0">
        {/* Mobile Drawer Trigger */}
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation menu"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
          className="lg:hidden w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0"
        >
          <Menu className="w-4 h-4" />
        </button>

        {/* Global Search / Command Palette Trigger */}
        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-secondary)',
          }}
          className="w-full max-w-[370px] h-10 px-3.5 rounded-full flex items-center justify-between gap-2 text-[13.5px] font-medium transition-colors hover:border-[var(--border-strong)]"
        >
          <span className="flex items-center gap-2.5 truncate">
            <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
            <span className="truncate">Search or run a command</span>
          </span>
          <kbd
            className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-tight shrink-0"
            style={{
              color: 'var(--text-muted)',
            }}
          >
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Right Action Cluster */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Notifications Bell */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
            aria-expanded={notifOpen}
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
            className="relative w-10 h-10 rounded-full inline-flex items-center justify-center transition-colors hover:border-[var(--border-strong)]"
          >
            <Bell className="w-[17px] h-[17px]" />
            {unreadCount > 0 && (
              <span
                className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full text-[10.5px] font-extrabold inline-flex items-center justify-center tabular-nums text-white"
                style={{ backgroundColor: '#E5484D' }}
              >
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div
              className="absolute right-0 mt-2 w-[330px] max-w-[calc(100vw-24px)] rounded-[20px] p-2 z-40 animate-modal"
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                boxShadow: 'var(--shadow-overlay)',
              }}
            >
              <div className="flex items-center justify-between px-3 py-2">
                <span className="text-[13.5px] font-bold">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-[12px] font-semibold hover:underline"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="space-y-1 max-h-72 overflow-y-auto">
                {notifications.map((item) => {
                  const Icon =
                    item.kind === 'late'
                      ? AlertTriangle
                      : item.kind === 'overbooked'
                        ? Users
                        : MessageSquare;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(item.id);
                        setNotifOpen(false);
                        if (item.taskId) {
                          openTaskPanel(item.taskId);
                        } else if (item.targetPage) {
                          navigate(item.targetPage);
                        }
                      }}
                      className="w-full flex items-start gap-2.5 p-2.5 rounded-2xl text-left transition-colors hover:bg-[var(--bg-surface-subtle)]"
                    >
                      <span
                        className="w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0 mt-0.5"
                        style={{
                          backgroundColor:
                            item.kind === 'late' || item.kind === 'overbooked'
                              ? 'var(--danger-bg)'
                              : 'var(--bg-surface-muted)',
                          color:
                            item.kind === 'late' || item.kind === 'overbooked'
                              ? 'var(--danger-text)'
                              : 'var(--text-primary)',
                        }}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-bold truncate">{item.title}</span>
                          {!item.read && (
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: '#E5484D' }}
                            />
                          )}
                        </span>
                        <span
                          className="block text-[12px] line-clamp-2 mt-0.5"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {item.detail}
                        </span>
                        <span
                          className="block text-[11px] mt-1"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {item.timeLabel}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Light / Dark Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={
            resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
          }
          title={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
          className="w-10 h-10 rounded-full inline-flex items-center justify-center transition-colors hover:border-[var(--border-strong)]"
        >
          {resolvedTheme === 'dark' ? (
            <Sun className="w-[17px] h-[17px]" />
          ) : (
            <Moon className="w-[17px] h-[17px]" />
          )}
        </button>

        {/* Primary CTA: + New task */}
        <button
          type="button"
          onClick={() => openNewTaskModal()}
          style={{
            backgroundColor: 'var(--bg-pill-active)',
            color: 'var(--text-pill-active)',
          }}
          className="h-10 px-4 rounded-full inline-flex items-center gap-1.5 text-[13.5px] font-bold transition-opacity hover:opacity-90 cursor-pointer"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>New task</span>
        </button>
      </div>
    </header>
  );
}
