import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Globe,
  ImagePlus,
  Lock,
  Monitor,
  Moon,
  Pencil,
  RotateCcw,
  Shield,
  Sun,
  Upload,
  UserPlus,
} from 'lucide-react';
import {
  SIDEBAR_MENUS,
  canAccessMenu,
  isAdminRole,
} from '../lib/permissions';
import { useStore } from '../lib/store';
import type { ThemePreference } from '../lib/types';
import { Avatar, BrandLogo } from '../components/shared';

export function SettingsPage() {
  const {
    workspace,
    people,
    currentUser,
    rolePermissions,
    themePreference,
    resolvedTheme,
    setThemePreference,
    switchCurrentUser,
    updateWorkspace,
    toggleRoleMenuPermission,
    resetRolePermissions,
    openProfileModal,
    setTeamModalOpen,
    exportWorkspaceJson,
    importWorkspaceJson,
    resetDemoData,
    requestConfirm,
  } = useStore();

  const distinctRoles = useMemo(() => {
    const set = new Set<string>(['Head', 'Lead', 'Project Manager']);
    for (const p of people) {
      if (p.role.trim()) set.add(p.role.trim());
    }
    return Array.from(set);
  }, [people]);

  const [studioName, setStudioName] = useState(workspace.name);
  const [defaultHours, setDefaultHours] = useState(workspace.defaultHoursPerDay);
  const [logoUrl, setLogoUrl] = useState(workspace.logoUrl ?? '');
  const [faviconUrl, setFaviconUrl] = useState(workspace.faviconUrl ?? '');
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const faviconInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setStudioName(workspace.name);
    setDefaultHours(workspace.defaultHoursPerDay);
    setLogoUrl(workspace.logoUrl ?? '');
    setFaviconUrl(workspace.faviconUrl ?? '');
  }, [workspace.name, workspace.defaultHoursPerDay, workspace.logoUrl, workspace.faviconUrl]);

  const resizeImageToDataUrl = (file: File, size: number, onDone: (url: string) => void) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        onDone(canvas.toDataURL('image/png', 0.92));
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadJson = () => {
    const json = exportWorkspaceJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workspace.name.toLowerCase().replace(/\s+/g, '-')}-project-management-dashboard.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 max-w-[920px]">
      <div>
        <h1 className="text-[30px] font-extrabold tracking-tight leading-tight">Settings</h1>
        <p className="text-[13.5px] font-medium mt-1" style={{ color: 'var(--text-secondary)' }}>
          Workspace preferences, appearance, notifications, and local data portability
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Workspace General */}
        <section
          data-tour="settings-workspace"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
          className="p-5 sm:p-6 rounded-[24px] space-y-4"
        >
          <h2 className="text-[17px] font-extrabold tracking-tight">Workspace</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!studioName.trim()) return;
              const ok = await requestConfirm({
                title: 'Simpan pengaturan workspace?',
                message: `Nama workspace "${studioName.trim()}" dan kapasitas default ${defaultHours} Hr/hari akan disimpan.`,
                confirmLabel: 'Simpan',
                tone: 'primary',
              });
              if (!ok) return;
              updateWorkspace({
                name: studioName.trim(),
                defaultHoursPerDay: defaultHours,
                logoUrl: logoUrl || undefined,
                faviconUrl: faviconUrl || undefined,
              });
            }}
            className="space-y-3.5"
          >
            <div>
              <label htmlFor="ws-name" className="block text-[12.5px] font-bold mb-1.5">
                Studio or team name
              </label>
              <input
                id="ws-name"
                type="text"
                value={studioName}
                onChange={(e) => setStudioName(e.target.value)}
                style={{
                  backgroundColor: 'var(--bg-surface-subtle)',
                  border: '1px solid var(--border-subtle)',
                }}
                className="w-full h-10 px-3.5 rounded-xl text-[13.5px] font-semibold outline-none focus:border-[var(--border-strong)]"
              />
            </div>

            <div>
              <label htmlFor="ws-hours" className="block text-[12.5px] font-bold mb-1.5">
                Default daily working capacity
              </label>
              <select
                id="ws-hours"
                value={defaultHours}
                onChange={(e) => setDefaultHours(Number(e.target.value))}
                style={{
                  backgroundColor: 'var(--bg-surface-subtle)',
                  border: '1px solid var(--border-subtle)',
                }}
                className="w-full h-10 px-3 rounded-xl text-[13.5px] font-bold tabular-nums outline-none"
              >
                <option value={8}>8 hours / day (40 h/week)</option>
                <option value={6.4}>6.4 hours / day (32 h/week)</option>
                <option value={6}>6 hours / day (30 h/week)</option>
              </select>
            </div>

            {/* Brand Logo & Browser Favicon */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div
                className="flex items-center gap-3 p-3 rounded-2xl"
                style={{
                  backgroundColor: 'var(--bg-surface-subtle)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <BrandLogo size={38} logoUrl={logoUrl || undefined} />
                <div className="min-w-0 flex-1">
                  <div className="text-[12px] font-bold">Brand Logo</div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) resizeImageToDataUrl(f, 160, setLogoUrl);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-strong)',
                        color: 'var(--text-primary)',
                      }}
                      className="h-7 px-2.5 rounded-full inline-flex items-center gap-1 text-[11px] font-bold hover:opacity-85 cursor-pointer"
                    >
                      <ImagePlus className="w-3 h-3" />
                      <span>{logoUrl ? 'Ganti' : 'Upload'}</span>
                    </button>
                    {logoUrl && (
                      <button
                        type="button"
                        onClick={() => setLogoUrl('')}
                        style={{
                          backgroundColor: 'var(--danger-bg)',
                          color: 'var(--danger-text)',
                        }}
                        className="h-7 px-2 rounded-full text-[11px] font-bold hover:opacity-85 cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div
                className="flex items-center gap-3 p-3 rounded-2xl"
                style={{
                  backgroundColor: 'var(--bg-surface-subtle)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div
                  className="w-[38px] h-[38px] rounded-xl flex items-center justify-center overflow-hidden shrink-0"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  {faviconUrl ? (
                    <img
                      src={faviconUrl}
                      alt="Favicon preview"
                      className="w-6 h-6 object-cover rounded"
                    />
                  ) : (
                    <Globe className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[12px] font-bold">Favicon (Tab)</div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <input
                      ref={faviconInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) resizeImageToDataUrl(f, 64, setFaviconUrl);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => faviconInputRef.current?.click()}
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-strong)',
                        color: 'var(--text-primary)',
                      }}
                      className="h-7 px-2.5 rounded-full inline-flex items-center gap-1 text-[11px] font-bold hover:opacity-85 cursor-pointer"
                    >
                      <ImagePlus className="w-3 h-3" />
                      <span>{faviconUrl ? 'Ganti' : 'Upload'}</span>
                    </button>
                    {faviconUrl && (
                      <button
                        type="button"
                        onClick={() => setFaviconUrl('')}
                        style={{
                          backgroundColor: 'var(--danger-bg)',
                          color: 'var(--danger-text)',
                        }}
                        className="h-7 px-2 rounded-full text-[11px] font-bold hover:opacity-85 cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <button
              type="submit"
              style={{
                backgroundColor: 'var(--bg-pill-active)',
                color: 'var(--text-pill-active)',
              }}
              className="h-9 px-4 rounded-full text-[13px] font-bold hover:opacity-90 cursor-pointer"
            >
              Save workspace
            </button>
          </form>
        </section>

        {/* Appearance & Theme */}
        <section
          data-tour="settings-appearance"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
          className="p-5 sm:p-6 rounded-[24px] space-y-4"
        >
          <div>
            <h2 className="text-[17px] font-extrabold tracking-tight">Appearance</h2>
            <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Choose how Project Management Dashboard renders across your devices.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'light', label: 'Light', icon: Sun },
                { id: 'dark', label: 'Dark', icon: Moon },
                {
                  id: 'system',
                  label: `System (${resolvedTheme})`,
                  icon: Monitor,
                },
              ] as {
                id: ThemePreference;
                label: string;
                icon: React.ComponentType<{ className?: string }>;
              }[]
            ).map((opt) => {
              const Icon = opt.icon;
              const active = themePreference === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setThemePreference(opt.id)}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--bg-pill-active)',
                          color: 'var(--text-pill-active)',
                        }
                      : {
                          backgroundColor: 'var(--bg-surface-subtle)',
                          border: '1px solid var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }
                  }
                  className="p-3 rounded-2xl flex flex-col items-center justify-center gap-1.5 text-[12.5px] font-bold transition-colors cursor-pointer"
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-center leading-tight">{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Alerts Toggles */}
          <div className="pt-2 border-t space-y-2.5" style={{ borderColor: 'var(--border-subtle)' }}>
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-[13px] font-semibold">
                Highlight overdue tasks in project badges
              </span>
              <input
                type="checkbox"
                checked={workspace.overdueAlerts}
                onChange={(e) => updateWorkspace({ overdueAlerts: e.target.checked })}
                className="w-4 h-4 accent-[#4DC28D] cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <span className="text-[13px] font-semibold">
                Warn when daily hours exceed working capacity
              </span>
              <input
                type="checkbox"
                checked={workspace.overbookedAlerts}
                onChange={(e) => updateWorkspace({ overbookedAlerts: e.target.checked })}
                className="w-4 h-4 accent-[#4DC28D] cursor-pointer"
              />
            </label>
          </div>
        </section>

        {/* Active Perspective */}
        <section
          data-tour="settings-active-profile"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
          className="p-5 sm:p-6 rounded-[24px] space-y-3"
        >
          <div>
            <h2 className="text-[17px] font-extrabold tracking-tight">Active profile</h2>
            <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Switch the signed-in planner perspective for greetings and comments.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {people.map((person) => {
              const active = person.id === currentUser.id;
              return (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => switchCurrentUser(person.id)}
                  style={{
                    backgroundColor: active
                      ? 'var(--proj-blue-soft)'
                      : 'var(--bg-surface-subtle)',
                    border: active
                      ? '1.5px solid #639EFF'
                      : '1px solid var(--border-subtle)',
                  }}
                  className="p-2.5 rounded-2xl flex items-center gap-2.5 text-left cursor-pointer"
                >
                  <Avatar person={person} size="md" />
                  <div className="min-w-0">
                    <div className="text-[13px] font-extrabold truncate">{person.name}</div>
                    <div className="text-[11.5px] truncate" style={{ color: 'var(--text-secondary)' }}>
                      {person.role}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Data Portability & Reset */}
        <section
          data-tour="settings-data"
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-card)',
          }}
          className="p-5 sm:p-6 rounded-[24px] flex flex-col justify-between gap-4"
        >
          <div>
            <h2 className="text-[17px] font-extrabold tracking-tight">Workspace data</h2>
            <p className="text-[12.5px] mt-0.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              All edits persist locally in your browser. Export a backup JSON snapshot or restore the original Kode Kilat Digital seed data at any time.
            </p>
          </div>

          {importError && (
            <div
              className="p-2.5 rounded-xl text-[12px] font-bold"
              style={{
                backgroundColor: 'var(--danger-bg)',
                color: 'var(--danger-text)',
              }}
            >
              {importError}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadJson}
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
              className="h-9 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-bold hover:border-[var(--border-strong)] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  const ok = importWorkspaceJson(String(reader.result ?? ''));
                  setImportError(ok ? null : 'Invalid Project Management Dashboard workspace JSON file.');
                };
                reader.readAsText(file);
                e.target.value = '';
              }}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
              className="h-9 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-bold hover:border-[var(--border-strong)] cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import JSON</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                const ok = await requestConfirm({
                  title: 'Reset semua data demo?',
                  message: 'Seluruh perubahan proyek, task, dan member akan dikembalikan ke data awal.',
                  confirmLabel: 'Reset data',
                  tone: 'danger',
                });
                if (ok) resetDemoData();
              }}
              style={{
                backgroundColor: 'var(--danger-bg)',
                color: 'var(--danger-text)',
              }}
              className="h-9 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-bold hover:opacity-90 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset demo data</span>
            </button>
          </div>
        </section>
      </div>

      {/* User Profiles CRUD */}
      <section
        data-tour="settings-users"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
        className="p-5 sm:p-6 rounded-[24px] space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-extrabold tracking-tight">
              User Accounts & Profiles
            </h2>
            <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Kelola foto profil, username, email, password, dan role setiap anggota tim.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTeamModalOpen(true)}
            style={{
              backgroundColor: 'var(--bg-pill-active)',
              color: 'var(--text-pill-active)',
            }}
            className="h-9 px-4 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-bold self-start sm:self-auto cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add user</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {people.map((person) => (
            <div
              key={person.id}
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
              className="p-3 rounded-2xl flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Avatar person={person} size="lg" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[13.5px] font-extrabold truncate">{person.name}</span>
                    <span
                      className="text-[11px] font-semibold truncate"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      @{person.username ?? person.firstName.toLowerCase()}
                    </span>
                  </div>
                  <div className="text-[12px] truncate" style={{ color: 'var(--text-secondary)' }}>
                    {person.role} · {person.email}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openProfileModal(person.id)}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                }}
                className="h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-[12px] font-bold hover:border-[var(--border-strong)] shrink-0 cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
                <span>Edit</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Role Permissions Matrix (Sidebar Menus Only) */}
      <section
        data-tour="settings-permissions"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
        className="p-5 sm:p-6 rounded-[24px] space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4" />
              <h2 className="text-[17px] font-extrabold tracking-tight">
                Role Permissions (Sidebar Menus)
              </h2>
            </div>
            <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Role Head, Lead, dan Project Manager memiliki akses penuh ke seluruh menu. Role lain tidak dapat mengakses Settings maupun mengubah profil user lain.
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
            const ok = await requestConfirm({
              title: 'Reset role permissions?',
              message: 'Semua pengaturan akses menu sidebar per role akan dikembalikan ke default.',
              confirmLabel: 'Reset default',
              tone: 'danger',
            });
            if (ok) resetRolePermissions();
          }}
            style={{
              backgroundColor: 'var(--bg-surface-subtle)',
              border: '1px solid var(--border-subtle)',
            }}
            className="h-8 px-3.5 rounded-full text-[12px] font-bold hover:border-[var(--border-strong)] self-start sm:self-auto cursor-pointer"
          >
            Reset defaults
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left">
            <thead>
              <tr
                className="border-b text-[12px] font-bold"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                <th className="py-2.5 pr-3">Role</th>
                {SIDEBAR_MENUS.map((m) => (
                  <th key={m.id} className="py-2.5 px-2 text-center">
                    {m.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {distinctRoles.map((roleName) => {
                const admin = isAdminRole(roleName);
                return (
                  <tr key={roleName}>
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-extrabold">{roleName}</span>
                        {admin && (
                          <span
                            className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                            style={{
                              backgroundColor: 'var(--proj-blue-soft)',
                              color: 'var(--proj-blue-text)',
                            }}
                          >
                            Full access
                          </span>
                        )}
                      </div>
                    </td>
                    {SIDEBAR_MENUS.map((m) => {
                      const allowed = canAccessMenu({ role: roleName }, m.id, rolePermissions);
                      const lockedSettings = m.id === 'settings' && !admin;
                      return (
                        <td key={m.id} className="py-2.5 px-2 text-center">
                          {lockedSettings ? (
                            <span
                              title="Hanya Head, Lead, dan Project Manager yang dapat mengakses Settings"
                              className="inline-flex items-center justify-center opacity-45"
                            >
                              <Lock className="w-3.5 h-3.5" />
                            </span>
                          ) : (
                            <input
                              type="checkbox"
                              aria-label={`${roleName} access to ${m.label}`}
                              checked={allowed}
                              onChange={() => toggleRoleMenuPermission(roleName, m.id)}
                              className="w-4 h-4 accent-[#4DC28D] cursor-pointer"
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
