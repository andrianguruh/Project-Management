import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Compass,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  Search,
  Sun,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { formatNotificationTimeWib } from '../lib/dates';
import { useStore } from '../lib/store';
import { startGuidedTour } from '../lib/tour';
import { ModalDialog } from './shared';

export function TopBar() {
  const {
    route,
    notifications,
    resolvedTheme,
    toggleTheme,
    openNewTaskModal,
    setCommandOpen,
    setMobileNavOpen,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    clearAllNotifications,
    addNotification,
    requestConfirm,
    openTaskPanel,
    navigate,
  } = useStore();

  const [notifOpen, setNotifOpen] = useState(false);
  const [allNotifsOpen, setAllNotifsOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const notifRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const sortedNotifications = useMemo(
    () =>
      [...notifications].sort((a, b) =>
        (b.createdAt ?? '').localeCompare(a.createdAt ?? '')
      ),
    [notifications]
  );

  const isLocalHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  const handleCreateSampleNotif = () => {
    addNotification({
      title: 'Update jadwal sprint — iCAR Indonesia',
      detail: 'Notifikasi contoh real-time (GMT+7 Jakarta) untuk pengujian di local/staging.',
      kind: 'schedule',
      targetPage: 'timeline',
    });
  };

  const unreadCount = sortedNotifications.filter((n) => !n.read).length;

  const handleDeleteOne = async (id: string, title: string) => {
    const ok = await requestConfirm({
      title: 'Hapus notifikasi?',
      message: `Notifikasi "${title}" akan dihapus.`,
      confirmLabel: 'Hapus',
      tone: 'danger',
    });
    if (ok) deleteNotification(id);
  };

  const handleClearAll = async () => {
    const ok = await requestConfirm({
      title: 'Hapus semua notifikasi?',
      message: `Seluruh ${notifications.length} notifikasi akan dihapus permanen.`,
      confirmLabel: 'Hapus semua',
      tone: 'danger',
    });
    if (ok) clearAllNotifications();
  };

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
          data-tour="topbar-search"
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
        {/* Interactive Guided Tour Trigger (Driver.js — Page Specific) */}
        <button
          type="button"
          onClick={() => startGuidedTour(route.page)}
          title="Mulai Guide Tour untuk halaman ini"
          aria-label="Guide Tour"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
          className="h-10 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-bold transition-colors hover:border-[var(--border-strong)] cursor-pointer"
        >
          <Compass className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">Guide Tour</span>
        </button>

        {/* Notifications Bell */}
        <div ref={notifRef} data-tour="topbar-notifications" className="relative">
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
                {notifications.length === 0 ? (
                  <div
                    className="py-8 px-4 text-center text-[12.5px] font-medium"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Tidak ada notifikasi.
                  </div>
                ) : (
                  sortedNotifications.slice(0, 5).map((item) => {
                    const Icon =
                      item.kind === 'late'
                        ? AlertTriangle
                        : item.kind === 'overbooked'
                          ? Users
                          : MessageSquare;
                    return (
                      <div
                        key={item.id}
                        className="group flex items-start gap-1 p-1 rounded-2xl transition-colors hover:bg-[var(--bg-surface-subtle)]"
                      >
                        <button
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
                          className="flex-1 min-w-0 flex items-start gap-2.5 p-1.5 text-left cursor-pointer"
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
                              {formatNotificationTimeWib(item.createdAt, item.timeLabel, nowMs)}
                            </span>
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDeleteOne(item.id, item.title);
                          }}
                          aria-label={`Delete notification ${item.title}`}
                          title="Delete notification"
                          className="w-7 h-7 rounded-full inline-flex items-center justify-center shrink-0 mt-1.5 opacity-60 hover:opacity-100 hover:bg-[var(--danger-bg)] cursor-pointer"
                          style={{ color: 'var(--danger-text)' }}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Popover Footer: View all & Delete all */}
              <div
                className="mt-1.5 pt-2 px-2 border-t flex items-center justify-between gap-2"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    setAllNotifsOpen(true);
                  }}
                  className="text-[12px] font-bold hover:underline cursor-pointer"
                  style={{ color: 'var(--text-primary)' }}
                >
                  View all ({notifications.length})
                </button>
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleClearAll()}
                    className="text-[12px] font-bold hover:underline cursor-pointer inline-flex items-center gap-1"
                    style={{ color: 'var(--danger-text)' }}
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Delete all</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Light / Dark Theme Toggle */}
        <button
          type="button"
          data-tour="topbar-theme"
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
          data-tour="topbar-new-task"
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
      {/* All Notifications Modal */}
      <ModalDialog
        open={allNotifsOpen}
        onClose={() => setAllNotifsOpen(false)}
        labelledBy="all-notifs-title"
        maxWidthClass="max-w-[560px]"
      >
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 id="all-notifs-title" className="text-[18px] font-extrabold tracking-tight">
                All Notifications
              </h2>
              <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                {notifications.length} total · {unreadCount} unread
              </p>
            </div>
            <div className="flex items-center gap-2">
              {isLocalHost && (
                <button
                  type="button"
                  onClick={handleCreateSampleNotif}
                  style={{
                    backgroundColor: 'var(--bg-pill-active)',
                    color: 'var(--text-pill-active)',
                  }}
                  className="h-8 px-3 rounded-full text-[12px] font-bold hover:opacity-90 cursor-pointer"
                >
                  + Sample notif
                </button>
              )}
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  style={{
                    backgroundColor: 'var(--bg-surface-subtle)',
                    border: '1px solid var(--border-subtle)',
                  }}
                  className="h-8 px-3 rounded-full text-[12px] font-bold hover:border-[var(--border-strong)] cursor-pointer"
                >
                  Mark all read
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={() => void handleClearAll()}
                  style={{
                    backgroundColor: 'var(--danger-bg)',
                    color: 'var(--danger-text)',
                  }}
                  className="h-8 px-3 rounded-full text-[12px] font-bold inline-flex items-center gap-1 hover:opacity-90 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete all</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setAllNotifsOpen(false)}
                aria-label="Close notifications modal"
                className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="space-y-1.5 max-h-[60dvh] overflow-y-auto pr-1">
            {notifications.length === 0 ? (
              <div
                className="py-12 text-center text-[13.5px] font-medium rounded-2xl"
                style={{
                  backgroundColor: 'var(--bg-surface-subtle)',
                  color: 'var(--text-muted)',
                }}
              >
                Tidak ada notifikasi saat ini.
              </div>
            ) : (
              sortedNotifications.map((item) => {
                const Icon =
                  item.kind === 'late'
                    ? AlertTriangle
                    : item.kind === 'overbooked'
                      ? Users
                      : MessageSquare;
                return (
                  <div
                    key={item.id}
                    style={{
                      backgroundColor: item.read ? 'transparent' : 'var(--bg-surface-subtle)',
                      border: '1px solid var(--border-subtle)',
                    }}
                    className="flex items-start gap-2 p-3 rounded-2xl transition-colors hover:border-[var(--border-strong)]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        markNotificationRead(item.id);
                        setAllNotifsOpen(false);
                        if (item.taskId) {
                          openTaskPanel(item.taskId);
                        } else if (item.targetPage) {
                          navigate(item.targetPage);
                        }
                      }}
                      className="flex-1 min-w-0 flex items-start gap-3 text-left cursor-pointer"
                    >
                      <span
                        className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 mt-0.5"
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
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="flex items-center gap-2">
                          <span className="text-[13.5px] font-bold">{item.title}</span>
                          {!item.read && (
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: '#E5484D' }}
                            />
                          )}
                        </span>
                        <span
                          className="block text-[12.5px] mt-0.5 leading-relaxed"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {item.detail}
                        </span>
                        <span
                          className="block text-[11px] mt-1"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {formatNotificationTimeWib(item.createdAt, item.timeLabel, nowMs)}
                        </span>
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDeleteOne(item.id, item.title)}
                      aria-label={`Delete notification ${item.title}`}
                      title="Delete notification"
                      className="w-8 h-8 rounded-full inline-flex items-center justify-center shrink-0 hover:bg-[var(--danger-bg)] cursor-pointer"
                      style={{ color: 'var(--danger-text)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </ModalDialog>
    </header>
  );
}
