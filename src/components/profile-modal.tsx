import { useEffect, useRef, useState } from 'react';
import { Camera, Check, Eye, EyeOff, Trash2, X } from 'lucide-react';
import { canManageOtherProfiles } from '../lib/permissions';
import { useStore } from '../lib/store';
import { Avatar, ModalDialog } from './shared';

const AVATAR_SWATCHES = [
  { bg: '#FBE8A6', text: '#4D3800', label: 'Amber' },
  { bg: '#FAD6B8', text: '#4A2508', label: 'Orange Peach' },
  { bg: '#FFD6D6', text: '#691212', label: 'Crimson' },
  { bg: '#FAD4E2', text: '#591530', label: 'Rose' },
  { bg: '#E8D9FF', text: '#3B1178', label: 'Violet' },
  { bg: '#DCE0FF', text: '#1E2775', label: 'Indigo' },
  { bg: '#D4E4FF', text: '#132E5C', label: 'Sky Blue' },
  { bg: '#CCF2FA', text: '#0B4657', label: 'Cyan' },
  { bg: '#C9F2EA', text: '#0C4A40', label: 'Teal' },
  { bg: '#CBEFD9', text: '#114227', label: 'Emerald' },
];

function resizeImageToDataUrl(file: File, maxSize = 180): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ProfileModal() {
  const {
    people,
    currentUser,
    profileModalPersonId,
    closeProfileModal,
    savePerson,
    removePerson,
    requestConfirm,
  } = useStore();

  const targetPerson = people.find((p) => p.id === profileModalPersonId) ?? null;
  const isAdmin = canManageOtherProfiles(currentUser);
  const isSelf = targetPerson?.id === currentUser.id;
  const canEdit = Boolean(targetPerson && (isSelf || isAdmin));

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('');
  const [hoursPerDay, setHoursPerDay] = useState(8);
  const [avatarBg, setAvatarBg] = useState(AVATAR_SWATCHES[0].bg);
  const [avatarText, setAvatarText] = useState(AVATAR_SWATCHES[0].text);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!targetPerson) return;
    setName(targetPerson.name);
    setUsername(targetPerson.username ?? targetPerson.firstName.toLowerCase());
    setEmail(targetPerson.email);
    setPassword(targetPerson.password ?? '');
    setShowPassword(false);
    setRole(targetPerson.role);
    setHoursPerDay(targetPerson.hoursPerDay);
    setAvatarBg(targetPerson.avatarBg);
    setAvatarText(targetPerson.avatarText);
    setAvatarUrl(targetPerson.avatarUrl);
    setPhotoError(null);
  }, [targetPerson]);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('Pilih file gambar (PNG, JPG, WebP).');
      return;
    }
    try {
      const dataUrl = await resizeImageToDataUrl(file, 180);
      setAvatarUrl(dataUrl);
      setPhotoError(null);
    } catch {
      setPhotoError('Gagal memproses gambar profil.');
    }
    e.target.value = '';
  };

  return (
    <ModalDialog
      open={Boolean(targetPerson && canEdit)}
      onClose={closeProfileModal}
      labelledBy="profile-modal-title"
      maxWidthClass="max-w-[520px]"
    >
      {targetPerson && canEdit && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!name.trim() || !email.trim()) return;
            const ok = await requestConfirm({
              title: 'Simpan perubahan profil?',
              message: `Profil "${name.trim()}" (${email.trim()}) akan diperbarui.`,
              confirmLabel: 'Simpan profil',
              tone: 'primary',
            });
            if (!ok) return;
            savePerson({
              id: targetPerson.id,
              name: name.trim(),
              username: username.trim().toLowerCase().replace(/\s+/g, '.'),
              email: email.trim(),
              password: password.trim() || undefined,
              role: isAdmin ? role.trim() || targetPerson.role : targetPerson.role,
              avatarBg,
              avatarText,
              avatarUrl,
              hoursPerDay: isAdmin ? hoursPerDay : targetPerson.hoursPerDay,
            });
            closeProfileModal();
          }}
          className="p-6 space-y-4 max-h-[90dvh] overflow-y-auto"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 id="profile-modal-title" className="text-[18px] font-extrabold tracking-tight">
                {isSelf ? 'Edit my profile' : `Edit profile — ${targetPerson.name}`}
              </h1>
              <p className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>
                Update photo, username, email, and password
              </p>
            </div>
            <button
              type="button"
              onClick={closeProfileModal}
              aria-label="Close profile modal"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Profile Photo Section */}
          <div
            className="p-4 rounded-2xl flex items-center gap-4"
            style={{
              backgroundColor: 'var(--bg-surface-subtle)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <Avatar
              person={{
                name: name || targetPerson.name,
                initials: targetPerson.initials,
                avatarBg,
                avatarText,
                avatarUrl,
              }}
              size="xl"
              className="!w-16 !h-16 !text-[20px]"
            />

            <div className="space-y-2 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoSelect}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  style={{
                    backgroundColor: 'var(--bg-pill-active)',
                    color: 'var(--text-pill-active)',
                  }}
                  className="h-8 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[12px] font-bold hover:opacity-90 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{avatarUrl ? 'Change photo' : 'Upload photo'}</span>
                </button>

                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl(undefined)}
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                    className="h-8 px-3 rounded-full text-[12px] font-bold hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Remove photo
                  </button>
                )}
              </div>

              {photoError ? (
                <p className="text-[11.5px] font-bold" style={{ color: 'var(--danger-text)' }}>
                  {photoError}
                </p>
              ) : (
                <p className="text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
                  PNG, JPG, atau WebP. Otomatis dioptimalkan ke 180×180px.
                </p>
              )}
            </div>
          </div>

          {/* Name & Username */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="prof-name" className="block text-[12.5px] font-bold mb-1.5">
                Full name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-strong)',
                }}
                className="w-full h-10 px-3.5 rounded-xl text-[13.5px] font-semibold outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-username" className="block text-[12.5px] font-bold mb-1.5">
                Username
              </label>
              <input
                id="prof-username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="username"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-strong)',
                }}
                className="w-full h-10 px-3.5 rounded-xl text-[13.5px] font-semibold outline-none"
              />
            </div>
          </div>

          {/* Email & Password */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="prof-email" className="block text-[12.5px] font-bold mb-1.5">
                Email
              </label>
              <input
                id="prof-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                }}
                className="w-full h-10 px-3.5 rounded-xl text-[13.5px] font-medium outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-password" className="block text-[12.5px] font-bold mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="prof-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Set new password..."
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                  className="w-full h-10 pl-3.5 pr-9 rounded-xl text-[13.5px] font-medium outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Role & Daily Capacity (Editable by Admin Roles Only) */}
          {isAdmin && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="prof-role" className="block text-[12.5px] font-bold mb-1.5">
                  Role
                </label>
                <input
                  id="prof-role"
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                  className="w-full h-10 px-3.5 rounded-xl text-[13.5px] font-semibold outline-none"
                />
              </div>

              <div>
                <label htmlFor="prof-hours" className="block text-[12.5px] font-bold mb-1.5">
                  Working capacity
                </label>
                <select
                  id="prof-hours"
                  value={hoursPerDay}
                  onChange={(e) => setHoursPerDay(Number(e.target.value))}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-subtle)',
                  }}
                  className="w-full h-10 px-3 rounded-xl text-[13.5px] font-bold tabular-nums outline-none"
                >
                  <option value={8}>8 Hr/day (40 Hr/wk)</option>
                  <option value={6.4}>6.4 Hr/day (32 Hr/wk)</option>
                  <option value={4.8}>4.8 Hr/day (24 Hr/wk)</option>
                  <option value={4}>4 Hr/day (20 Hr/wk)</option>
                </select>
              </div>
            </div>
          )}

          {/* Badge Color Swatches */}
          <div>
            <span className="block text-[12px] font-bold mb-1.5" style={{ color: 'var(--text-secondary)' }}>
              Badge accent color
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {AVATAR_SWATCHES.map((sw) => {
                const active = avatarBg === sw.bg;
                return (
                  <button
                    key={sw.bg}
                    type="button"
                    onClick={() => {
                      setAvatarBg(sw.bg);
                      setAvatarText(sw.text);
                    }}
                    title={sw.label}
                    style={{
                      backgroundColor: sw.bg,
                      color: sw.text,
                      boxShadow: active ? '0 0 0 2px var(--text-primary)' : undefined,
                    }}
                    className="w-6 h-6 rounded-full inline-flex items-center justify-center cursor-pointer"
                  >
                    {active && <Check className="w-3 h-3 stroke-[3]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer */}
          <div
            className="pt-3 border-t flex items-center justify-between gap-2"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            {isAdmin && !isSelf && people.length > 1 ? (
              <button
                type="button"
                onClick={async () => {
                  const ok = await requestConfirm({
                    title: 'Hapus user ini?',
                    message: `Akun profil "${targetPerson.name}" akan dihapus permanen dari daftar tim.`,
                    confirmLabel: 'Hapus user',
                    tone: 'danger',
                  });
                  if (ok) {
                    removePerson(targetPerson.id);
                    closeProfileModal();
                  }
                }}
                style={{
                  backgroundColor: 'var(--danger-bg)',
                  color: 'var(--danger-text)',
                }}
                className="h-10 px-4 rounded-full inline-flex items-center gap-1.5 text-[13px] font-bold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete user</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={closeProfileModal}
                style={{ border: '1px solid var(--border-subtle)' }}
                className="h-10 px-4 rounded-full text-[13px] font-bold hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{
                  backgroundColor: 'var(--bg-pill-active)',
                  color: 'var(--text-pill-active)',
                }}
                className="h-10 px-5 rounded-full text-[13px] font-bold hover:opacity-90 cursor-pointer"
              >
                Save profile
              </button>
            </div>
          </div>
        </form>
      )}
    </ModalDialog>
  );
}
