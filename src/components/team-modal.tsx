import { useEffect, useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useStore } from '../lib/store';
import type { Person } from '../lib/types';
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

export function TeamModal() {
  const {
    people,
    workspace,
    isTeamModalOpen,
    teamModalEditPersonId,
    setTeamModalOpen,
    savePerson,
    removePerson,
    requestConfirm,
  } = useStore();

  // Add New Member state
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [email, setEmail] = useState('');
  const [hoursPerDay, setHoursPerDay] = useState<number>(workspace.defaultHoursPerDay);
  const [swatchIdx, setSwatchIdx] = useState<number>(0);

  // Inline Edit Member state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editHours, setEditHours] = useState<number>(8);
  const [editSwatch, setEditSwatch] = useState<{ bg: string; text: string }>(AVATAR_SWATCHES[0]);

  const startEditing = (person: Person) => {
    setEditingId(person.id);
    setEditName(person.name);
    setEditRole(person.role);
    setEditEmail(person.email);
    setEditHours(person.hoursPerDay);
    setEditSwatch({ bg: person.avatarBg, text: person.avatarText });
  };

  useEffect(() => {
    if (!isTeamModalOpen) {
      setEditingId(null);
      return;
    }
    setSwatchIdx(people.length % AVATAR_SWATCHES.length);
    if (teamModalEditPersonId) {
      const target = people.find((p) => p.id === teamModalEditPersonId);
      if (target) {
        startEditing(target);
      }
    } else {
      setEditingId(null);
    }
  }, [isTeamModalOpen, teamModalEditPersonId, people]);

  const commitEdit = async (personId: string) => {
    if (!editName.trim() || !editRole.trim()) return;
    const ok = await requestConfirm({
      title: 'Simpan perubahan member?',
      message: `Data member "${editName.trim()}" (${editRole.trim()}) akan diperbarui.`,
      confirmLabel: 'Simpan',
      tone: 'primary',
    });
    if (!ok) return;
    savePerson({
      id: personId,
      name: editName.trim(),
      role: editRole.trim(),
      email:
        editEmail.trim() ||
        `${editName.trim().toLowerCase().split(/\s+/)[0]}@kodekilat.digital`,
      avatarBg: editSwatch.bg,
      avatarText: editSwatch.text,
      hoursPerDay: editHours,
    });
    setEditingId(null);
  };

  return (
    <ModalDialog
      open={isTeamModalOpen}
      onClose={() => setTeamModalOpen(false)}
      labelledBy="team-modal-title"
      maxWidthClass="max-w-[580px]"
    >
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 id="team-modal-title" className="text-[18px] font-extrabold tracking-tight">
              Manage team members
            </h1>
            <p className="text-[12px] font-medium mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Add, edit, or remove studio members and set daily working capacity
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTeamModalOpen(false)}
            aria-label="Close team modal"
            className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Existing Members List with Inline Edit & Delete */}
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {people.map((person) => {
            const isEditingThis = editingId === person.id;

            if (isEditingThis) {
              return (
                <div
                  key={person.id}
                  className="p-3.5 rounded-2xl space-y-3"
                  style={{
                    backgroundColor: 'var(--bg-surface-subtle)',
                    border: '1.5px solid #639EFF',
                  }}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--text-secondary)' }}>
                        Full name
                      </label>
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-strong)',
                        }}
                        className="w-full h-9 px-3 rounded-xl text-[13px] font-semibold outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--text-secondary)' }}>
                        Role
                      </label>
                      <input
                        type="text"
                        value={editRole}
                        onChange={(e) => setEditRole(e.target.value)}
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-strong)',
                        }}
                        className="w-full h-9 px-3 rounded-xl text-[13px] font-semibold outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--text-secondary)' }}>
                        Work email
                      </label>
                      <input
                        type="email"
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                        }}
                        className="w-full h-9 px-3 rounded-xl text-[13px] outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold mb-1" style={{ color: 'var(--text-secondary)' }}>
                        Daily capacity
                      </label>
                      <select
                        value={editHours}
                        onChange={(e) => setEditHours(Number(e.target.value))}
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                        }}
                        className="w-full h-9 px-2.5 rounded-xl text-[13px] font-bold tabular-nums outline-none"
                      >
                        <option value={8}>8 Hr/day (40 Hr/wk)</option>
                        <option value={6.4}>6.4 Hr/day (32 Hr/wk)</option>
                        <option value={4.8}>4.8 Hr/day (24 Hr/wk)</option>
                        <option value={4}>4 Hr/day (20 Hr/wk)</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-bold mr-1" style={{ color: 'var(--text-secondary)' }}>
                        Accent (10):
                      </span>
                      {AVATAR_SWATCHES.map((sw) => {
                        const selected = editSwatch.bg === sw.bg;
                        return (
                          <button
                            key={sw.bg}
                            type="button"
                            onClick={() => setEditSwatch({ bg: sw.bg, text: sw.text })}
                            title={sw.label}
                            aria-label={`Accent color ${sw.label}`}
                            style={{
                              backgroundColor: sw.bg,
                              color: sw.text,
                              boxShadow: selected ? '0 0 0 2px var(--text-primary)' : undefined,
                            }}
                            className="w-6 h-6 rounded-full inline-flex items-center justify-center text-[10px] font-bold transition-transform hover:scale-105 cursor-pointer"
                          >
                            {selected && <Check className="w-3 h-3 stroke-[3]" />}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        style={{ border: '1px solid var(--border-subtle)' }}
                        className="h-8 px-3 rounded-full text-[12px] font-bold hover:bg-[var(--bg-surface)] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => commitEdit(person.id)}
                        style={{
                          backgroundColor: 'var(--bg-pill-active)',
                          color: 'var(--text-pill-active)',
                        }}
                        className="h-8 px-3.5 rounded-full text-[12px] font-bold cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={person.id}
                className="flex items-center justify-between gap-3 p-2.5 rounded-2xl"
                style={{ backgroundColor: 'var(--bg-surface-subtle)' }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar person={person} size="md" />
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-bold truncate">{person.name}</div>
                    <div className="text-[12px] truncate" style={{ color: 'var(--text-secondary)' }}>
                      {person.role} · {person.email}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className="px-2.5 py-1 rounded-full text-[11.5px] font-bold tabular-nums"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {person.hoursPerDay} Hr/d
                  </span>

                  <button
                    type="button"
                    onClick={() => startEditing(person)}
                    aria-label={`Edit ${person.name}`}
                    title="Edit member"
                    className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface-muted)] cursor-pointer"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>

                  {people.length > 1 && (
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await requestConfirm({
                          title: 'Hapus member ini?',
                          message: `Member "${person.name}" akan dihapus dari daftar tim.`,
                          confirmLabel: 'Hapus member',
                          tone: 'danger',
                        });
                        if (ok) removePerson(person.id);
                      }}
                      aria-label={`Remove ${person.name}`}
                      title="Delete member"
                      className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-[var(--danger-bg)] cursor-pointer"
                      style={{ color: 'var(--danger-text)' }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Add New Studio Member Form */}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!name.trim() || !role.trim()) return;
            const ok = await requestConfirm({
              title: 'Tambah member baru?',
              message: `Member "${name.trim()}" (${role.trim()}) akan ditambahkan ke tim.`,
              confirmLabel: 'Tambah member',
              tone: 'primary',
            });
            if (!ok) return;
            const swatch = AVATAR_SWATCHES[swatchIdx % AVATAR_SWATCHES.length];
            savePerson({
              name,
              role,
              email:
                email.trim() ||
                `${name.trim().toLowerCase().split(/\s+/)[0]}@kodekilat.digital`,
              avatarBg: swatch.bg,
              avatarText: swatch.text,
              hoursPerDay,
            });
            setName('');
            setRole('');
            setEmail('');
            setSwatchIdx((i) => (i + 1) % AVATAR_SWATCHES.length);
          }}
          className="pt-3 border-t space-y-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] font-extrabold">Add new team member</span>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold mr-0.5" style={{ color: 'var(--text-secondary)' }}>
                Accent:
              </span>
              {AVATAR_SWATCHES.map((sw, idx) => (
                <button
                  key={sw.bg}
                  type="button"
                  onClick={() => setSwatchIdx(idx)}
                  title={`Accent color: ${sw.label}`}
                  aria-label={`Accent color: ${sw.label}`}
                  style={{
                    backgroundColor: sw.bg,
                    color: sw.text,
                    boxShadow: swatchIdx === idx ? '0 0 0 2px var(--text-primary)' : undefined,
                  }}
                  className="w-5.5 h-5.5 rounded-full inline-flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
                >
                  {swatchIdx === idx && <Check className="w-3 h-3 stroke-[3]" />}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
              className="h-9 px-3 rounded-xl text-[13px] font-semibold outline-none"
            />
            <input
              type="text"
              required
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Role (e.g. Designer)"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
              className="h-9 px-3 rounded-xl text-[13px] font-semibold outline-none"
            />
            <select
              value={hoursPerDay}
              onChange={(e) => setHoursPerDay(Number(e.target.value))}
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
              className="h-9 px-2.5 rounded-xl text-[13px] font-bold tabular-nums outline-none"
            >
              <option value={8}>8 Hr / day (40 Hr/wk)</option>
              <option value={6.4}>6.4 Hr / day (32 Hr/wk)</option>
              <option value={4.8}>4.8 Hr / day (24 Hr/wk)</option>
              <option value={4}>4 Hr / day (20 Hr/wk)</option>
            </select>
          </div>
          <div className="flex items-center justify-between gap-2">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Work email (optional)"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
              className="flex-1 h-9 px-3 rounded-xl text-[13px] outline-none"
            />
            <button
              type="submit"
              style={{
                backgroundColor: 'var(--bg-pill-active)',
                color: 'var(--text-pill-active)',
              }}
              className="h-9 px-4 rounded-full inline-flex items-center gap-1.5 text-[13px] font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add person</span>
            </button>
          </div>
        </form>
      </div>
    </ModalDialog>
  );
}
