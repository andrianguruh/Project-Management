import { useEffect, useRef, useState } from 'react';
import { Check, ImagePlus, Trash2, UserPlus, X } from 'lucide-react';
import { getProjectStats } from '../lib/capacity';
import { addDays } from '../lib/dates';
import { useStore } from '../lib/store';
import type { ProjectColor } from '../lib/types';
import { Avatar, ModalDialog, ProjectDot } from './shared';

const COLORS: { id: ProjectColor; label: string }[] = [
  { id: 'amber', label: 'Amber' },
  { id: 'orange', label: 'Orange' },
  { id: 'red', label: 'Crimson' },
  { id: 'pink', label: 'Rose' },
  { id: 'purple', label: 'Violet' },
  { id: 'indigo', label: 'Indigo' },
  { id: 'blue', label: 'Sky Blue' },
  { id: 'cyan', label: 'Cyan' },
  { id: 'teal', label: 'Teal' },
  { id: 'green', label: 'Emerald' },
];

export function ProjectModal() {
  const {
    today,
    people,
    projects,
    tasks,
    currentUser,
    projectModalState,
    closeProjectModal,
    saveProject,
    deleteProject,
    setTeamModalOpen,
    requestConfirm,
  } = useStore();

  const editing = projectModalState.project;

  const [name, setName] = useState('');
  const [client, setClient] = useState('');
  const [color, setColor] = useState<ProjectColor>('amber');
  const [logoUrl, setLogoUrl] = useState<string>('');
  const [leadId, setLeadId] = useState(currentUser.id);
  const [memberIds, setMemberIds] = useState<string[]>([currentUser.id]);
  const [startDate, setStartDate] = useState(today);
  const [shipDate, setShipDate] = useState(addDays(today, 21));
  const [description, setDescription] = useState('');
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        setLogoUrl(canvas.toDataURL('image/png', 0.9));
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  useEffect(() => {
    if (!projectModalState.open) return;
    if (editing) {
      const stats = getProjectStats(editing, tasks, today);
      setName(editing.name);
      setClient(editing.client);
      setColor(editing.color);
      setLogoUrl(editing.logoUrl ?? '');
      setLeadId(editing.leadId);
      setMemberIds(stats.assignedPeopleIds);
      setStartDate(editing.startDate);
      setShipDate(editing.shipDate);
      setDescription(editing.description ?? '');
    } else {
      setName('');
      setClient('');
      setColor('amber');
      setLogoUrl('');
      setLeadId(currentUser.id);
      setMemberIds([currentUser.id]);
      setStartDate(today);
      setShipDate(addDays(today, 28));
      setDescription('');
    }
  }, [projectModalState, editing, currentUser.id, tasks, today]);

  const handleLeadChange = (nextLeadId: string) => {
    setLeadId(nextLeadId);
    setMemberIds((prev) =>
      prev.includes(nextLeadId) ? prev : [nextLeadId, ...prev]
    );
  };

  const toggleMember = (personId: string) => {
    if (personId === leadId) return; // Project lead is always included
    setMemberIds((prev) =>
      prev.includes(personId)
        ? prev.filter((id) => id !== personId)
        : [...prev, personId]
    );
  };

  return (
    <ModalDialog
      open={projectModalState.open}
      onClose={closeProjectModal}
      labelledBy="project-modal-title"
      maxWidthClass="max-w-[540px]"
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!name.trim() || !client.trim()) return;
          const ok = await requestConfirm({
            title: editing ? 'Simpan perubahan proyek?' : 'Buat proyek baru?',
            message: editing
              ? `Perubahan pada proyek "${name.trim()}" akan disimpan.`
              : `Proyek baru "${name.trim()}" (${client.trim()}) akan ditambahkan.`,
            confirmLabel: editing ? 'Simpan perubahan' : 'Buat proyek',
            tone: 'primary',
          });
          if (!ok) return;
          saveProject({
            id: editing?.id,
            name,
            client,
            color,
            logoUrl: logoUrl || undefined,
            leadId,
            memberIds: Array.from(new Set([leadId, ...memberIds])),
            startDate,
            shipDate: shipDate >= startDate ? shipDate : startDate,
            description,
          });
        }}
        className="p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ProjectDot color={color} size={11} />
            <h1 id="project-modal-title" className="text-[18px] font-extrabold tracking-tight">
              {editing ? 'Edit project' : 'New project'}
            </h1>
          </div>
          <button
            type="button"
            onClick={closeProjectModal}
            aria-label="Close project modal"
            className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Project Logo Upload */}
        <div
          className="flex items-center gap-3.5 p-3 rounded-2xl"
          style={{
            backgroundColor: 'var(--bg-surface-subtle)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div className="shrink-0">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={name || 'Project logo'}
                className="w-12 h-12 rounded-xl object-cover border"
                style={{ borderColor: 'var(--border-subtle)' }}
              />
            ) : (
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-[15px] font-extrabold uppercase"
                style={{
                  backgroundColor: `var(--proj-${color}-soft)`,
                  color: `var(--proj-${color}-text)`,
                  border: `1.5px dashed var(--proj-${color}-solid)`,
                }}
              >
                {(name.trim()[0] ?? 'P').toUpperCase()}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[12.5px] font-bold">Project logo</div>
            <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              Ditampilkan di sidebar (collapsed & expanded). PNG/JPG/WebP.
            </div>
          </div>
          <input
            ref={logoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={handleLogoUpload}
            className="hidden"
          />
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-strong)',
                color: 'var(--text-primary)',
              }}
              className="h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-[11.5px] font-bold hover:opacity-85 cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>{logoUrl ? 'Ganti' : 'Upload'}</span>
            </button>
            {logoUrl && (
              <button
                type="button"
                onClick={() => setLogoUrl('')}
                title="Hapus logo"
                style={{
                  backgroundColor: 'var(--danger-bg)',
                  color: 'var(--danger-text)',
                }}
                className="h-8 px-2.5 rounded-full text-[11.5px] font-bold hover:opacity-85 cursor-pointer"
              >
                Hapus
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="proj-name" className="block text-[12.5px] font-bold mb-1.5">
              Project name
            </label>
            <input
              id="proj-name"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Website relaunch"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-strong)',
              }}
              className="w-full h-10 px-3.5 rounded-xl text-[13.5px] font-semibold outline-none"
            />
          </div>

          <div>
            <label htmlFor="proj-client" className="block text-[12.5px] font-bold mb-1.5">
              Client
            </label>
            <input
              id="proj-client"
              type="text"
              required
              value={client}
              onChange={(e) => setClient(e.target.value)}
              placeholder="Northwind Coffee"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-strong)',
              }}
              className="w-full h-10 px-3.5 rounded-xl text-[13.5px] font-semibold outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="proj-lead" className="block text-[12.5px] font-bold mb-1.5">
              Project lead
            </label>
            <select
              id="proj-lead"
              value={leadId}
              onChange={(e) => handleLeadChange(e.target.value)}
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
              className="w-full h-10 px-3 rounded-xl text-[13.5px] font-semibold outline-none"
            >
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.role})
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-[12.5px] font-bold mb-1.5">
              Accent color <span className="font-normal text-[11.5px]" style={{ color: 'var(--text-muted)' }}>(10 colors)</span>
            </span>
            <div className="grid grid-cols-5 gap-1.5">
              {COLORS.map((c) => {
                const active = color === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setColor(c.id)}
                    title={c.label}
                    aria-label={c.label}
                    style={{
                      backgroundColor: active
                        ? 'var(--bg-surface-muted)'
                        : 'var(--bg-surface-subtle)',
                      border: active
                        ? '1.5px solid var(--text-primary)'
                        : '1px solid var(--border-subtle)',
                    }}
                    className="h-9 rounded-xl inline-flex items-center justify-center transition-transform hover:scale-[1.04] cursor-pointer"
                  >
                    <ProjectDot color={c.id} size={12} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Team Members Multi-Select */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[12.5px] font-bold">
              Team members on this project{' '}
              <span className="font-semibold tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                ({Array.from(new Set([leadId, ...memberIds])).length})
              </span>
            </span>
            <button
              type="button"
              onClick={() => {
                closeProjectModal();
                setTeamModalOpen(true);
              }}
              className="inline-flex items-center gap-1 text-[12px] font-bold hover:underline cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>New studio member</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto p-1 -m-1">
            {people.map((person) => {
              const isLead = person.id === leadId;
              const selected = isLead || memberIds.includes(person.id);
              return (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => toggleMember(person.id)}
                  style={{
                    backgroundColor: selected
                      ? 'var(--proj-blue-soft)'
                      : 'var(--bg-surface-subtle)',
                    border: selected
                      ? '1.5px solid #639EFF'
                      : '1px solid var(--border-subtle)',
                  }}
                  className={`p-2 rounded-xl flex items-center justify-between gap-2 text-left transition-colors ${
                    isLead ? 'cursor-default' : 'cursor-pointer hover:border-[var(--border-strong)]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Avatar person={person} size="sm" />
                    <span className="min-w-0">
                      <span className="block text-[12.5px] font-extrabold truncate leading-tight">
                        {person.name}
                      </span>
                      <span
                        className="block text-[11px] truncate"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {person.role}
                      </span>
                    </span>
                  </span>

                  {isLead ? (
                    <span
                      className="px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0"
                      style={{
                        backgroundColor: 'var(--bg-pill-active)',
                        color: 'var(--text-pill-active)',
                      }}
                    >
                      Lead
                    </span>
                  ) : selected ? (
                    <span className="w-5 h-5 rounded-full bg-[#3B82F6] text-white inline-flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="proj-start" className="block text-[12.5px] font-bold mb-1.5">
              Start date
            </label>
            <input
              id="proj-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
              className="w-full h-10 px-3 rounded-xl text-[13.5px] font-semibold tabular-nums outline-none"
            />
          </div>

          <div>
            <label htmlFor="proj-ship" className="block text-[12.5px] font-bold mb-1.5">
              Ship date
            </label>
            <input
              id="proj-ship"
              type="date"
              value={shipDate}
              min={startDate}
              onChange={(e) => setShipDate(e.target.value)}
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
              }}
              className="w-full h-10 px-3 rounded-xl text-[13.5px] font-semibold tabular-nums outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="proj-desc" className="block text-[12.5px] font-bold mb-1.5">
            Summary <span className="font-normal" style={{ color: 'var(--text-muted)' }}>optional</span>
          </label>
          <textarea
            id="proj-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Goals and deliverables for this engagement..."
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
            }}
            className="w-full p-3 rounded-xl text-[13.5px] outline-none"
          />
        </div>

        <div
          className="pt-2 border-t flex items-center justify-between"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          {editing && projects.length > 1 ? (
            <button
              type="button"
              onClick={async () => {
                const ok = await requestConfirm({
                  title: 'Hapus proyek ini?',
                  message: `Proyek "${editing.name}" beserta seluruh task di dalamnya akan dihapus.`,
                  confirmLabel: 'Hapus proyek',
                  tone: 'danger',
                });
                if (ok) deleteProject(editing.id);
              }}
              style={{
                backgroundColor: 'var(--danger-bg)',
                color: 'var(--danger-text)',
              }}
              className="h-10 px-4 rounded-full inline-flex items-center gap-1.5 text-[13px] font-bold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={closeProjectModal}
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
              {editing ? 'Save changes' : 'Create project'}
            </button>
          </div>
        </div>
      </form>
    </ModalDialog>
  );
}
