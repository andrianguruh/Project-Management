import { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  Archive,
  ArrowLeft,
  Check,
  Download,
  ExternalLink,
  Eye,
  FileUp,
  Link2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DOC_ACCEPT_ATTR,
  DOC_FORMAT_LABEL,
  DOC_GROUPS,
  DOC_KIND_META,
  DOC_TYPES,
  MAX_DOC_FILE_BYTES,
  canPreviewInBrowser,
  formatBytes,
  getDocFileKind,
  isAllowedDocFile,
} from '../lib/docs';
import { loadDocBlob, saveDocBlob } from '../lib/docs-db';
import { useStore } from '../lib/store';
import { SlidingPill, useSlidingIndicator } from '../components/sliding-indicator';
import type { ProjectDocument } from '../lib/types';
import { Avatar, ClientBadge, ModalDialog, ProjectDot } from '../components/shared';

export function DocsPage() {
  const {
    projects,
    people,
    documents,
    currentUser,
    route,
    navigate,
    addProjectDocument,
    removeProjectDocument,
    requestConfirm,
  } = useStore();

  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    route.projectId ?? projects[0]?.id ?? ''
  );
  const docsProjIndicator = useSlidingIndicator([
    route.projectId ?? selectedProjectId,
    projects.length,
  ]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploadingTypeId, setUploadingTypeId] = useState<string | null>(null);

  // Preview Modal State
  const [previewDoc, setPreviewDoc] = useState<ProjectDocument | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewText, setPreviewText] = useState<string | null>(null);

  // Add / Edit URL Modal State
  const [urlModal, setUrlModal] = useState<{
    open: boolean;
    docTypeId: string;
    docLabel: string;
  }>({ open: false, docTypeId: '', docLabel: '' });
  const [urlInput, setUrlInput] = useState('');
  const [urlTitle, setUrlTitle] = useState('');

  const openUrlModal = (docTypeId: string, docLabel: string, existing?: ProjectDocument) => {
    setUrlModal({ open: true, docTypeId, docLabel });
    setUrlInput(existing?.externalUrl ?? '');
    setUrlTitle(existing?.externalUrl ? existing.fileName : '');
  };

  const handleSaveUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!project || !urlModal.docTypeId) return;
    const rawUrl = urlInput.trim();
    if (!/^https?:\/\//i.test(rawUrl)) {
      setErrorMsg('URL harus diawali dengan https:// atau http://');
      return;
    }
    const label = urlTitle.trim() || rawUrl.replace(/^https?:\/\//i, '').slice(0, 60);
    const ok = await requestConfirm({
      title: 'Simpan link dokumen?',
      message: `Link "${label}" akan disimpan pada ${urlModal.docLabel} (${project.name}).`,
      confirmLabel: 'Simpan URL',
      tone: 'primary',
    });
    if (!ok) return;

    setErrorMsg(null);
    addProjectDocument({
      id: `doc-url-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      projectId: project.id,
      docTypeId: urlModal.docTypeId,
      fileName: label,
      fileSize: 0,
      mimeType: 'text/uri-list',
      externalUrl: rawUrl,
      uploadedById: currentUser.id,
      uploadedAt: new Date().toISOString(),
    });
    setUrlModal({ open: false, docTypeId: '', docLabel: '' });
    setUrlInput('');
    setUrlTitle('');
  };

  // Keep in sync when navigated from a specific project
  useEffect(() => {
    if (route.projectId && projects.some((p) => p.id === route.projectId)) {
      setSelectedProjectId(route.projectId);
    } else if (!projects.some((p) => p.id === selectedProjectId) && projects[0]) {
      setSelectedProjectId(projects[0].id);
    }
  }, [route.projectId, projects, selectedProjectId]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingDocTypeRef = useRef<string | null>(null);

  const project =
    projects.find((p) => p.id === selectedProjectId) ?? projects[0];
  const peopleMap = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);

  const projectDocs = useMemo(
    () => documents.filter((d) => d.projectId === project?.id),
    [documents, project?.id]
  );

  const { docsByType, fileDocsByType, urlDocsByType } = useMemo(() => {
    const anyMap = new Map<string, ProjectDocument>();
    const fileMap = new Map<string, ProjectDocument>();
    const urlMap = new Map<string, ProjectDocument>();
    for (const d of projectDocs) {
      anyMap.set(d.docTypeId, d);
      if (d.externalUrl) {
        urlMap.set(d.docTypeId, d);
      } else {
        fileMap.set(d.docTypeId, d);
      }
    }
    return { docsByType: anyMap, fileDocsByType: fileMap, urlDocsByType: urlMap };
  }, [projectDocs]);

  const completedCount = DOC_TYPES.filter((dt) => docsByType.has(dt.id)).length;
  const totalCount = DOC_TYPES.length;
  const completionPct = Math.round((completedCount / totalCount) * 100);

  // Export ZIP Modal State
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportSelectedTypes, setExportSelectedTypes] = useState<string[]>([]);
  const [exportingZip, setExportingZip] = useState(false);

  const filledDocTypes = useMemo(
    () => DOC_TYPES.filter((dt) => fileDocsByType.has(dt.id) || urlDocsByType.has(dt.id)),
    [fileDocsByType, urlDocsByType]
  );

  const openExportModal = () => {
    setExportSelectedTypes(filledDocTypes.map((dt) => dt.id));
    setExportModalOpen(true);
  };

  const toggleExportType = (docTypeId: string) => {
    setExportSelectedTypes((prev) =>
      prev.includes(docTypeId) ? prev.filter((id) => id !== docTypeId) : [...prev, docTypeId]
    );
  };

  const handleExportZip = async () => {
    if (!project || exportSelectedTypes.length === 0) return;
    setExportingZip(true);
    setErrorMsg(null);
    try {
      const zip = new JSZip();
      const linkEntries: { label: string; name: string; url: string }[] = [];

      for (const dt of DOC_TYPES) {
        if (!exportSelectedTypes.includes(dt.id)) continue;
        const safeFolder = dt.label.replace(/[^a-zA-Z0-9_-]+/g, '_');
        const fileDoc = fileDocsByType.get(dt.id);
        const urlDoc = urlDocsByType.get(dt.id);

        if (fileDoc) {
          const blob = await loadDocBlob(fileDoc.id);
          if (blob) {
            zip.file(`${safeFolder}/${fileDoc.fileName}`, blob);
          }
        }
        if (urlDoc?.externalUrl) {
          linkEntries.push({
            label: dt.label,
            name: urlDoc.fileName,
            url: urlDoc.externalUrl,
          });
          zip.file(
            `${safeFolder}/${urlDoc.fileName.replace(/[^a-zA-Z0-9._-]+/g, '_')}.url`,
            `[InternetShortcut]\nURL=${urlDoc.externalUrl}\n`
          );
        }
      }

      if (linkEntries.length > 0) {
        const txtLines = [
          `Project: ${project.name} (${project.client})`,
          `Exported: ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB`,
          '',
          ...linkEntries.map((e, i) => `${i + 1}. [${e.label}] ${e.name}\n   ${e.url}`),
        ];
        zip.file('document_links.txt', txtLines.join('\n'));

        const htmlLinks = linkEntries
          .map(
            (e) =>
              `<li style="margin:8px 0"><strong>${e.label}</strong>: <a href="${e.url}" target="_blank" rel="noopener noreferrer">${e.name}</a><br/><small style="color:#666">${e.url}</small></li>`
          )
          .join('');
        zip.file(
          'document_links.html',
          `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${project.name} - Document Links</title></head><body style="font-family:system-ui,sans-serif;max-width:720px;margin:32px auto;padding:0 16px"><h2>${project.name} (${project.client})</h2><p>Daftar link dokumen proyek:</p><ol>${htmlLinks}</ol></body></html>`
        );
      }

      const content = await zip.generateAsync({ type: 'blob' });
      const safeClient = project.client.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_|_$/g, '');
      const safeProj = project.name.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_|_$/g, '');
      const wibParts = new Intl.DateTimeFormat('sv-SE', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      })
        .format(new Date())
        .replace(' ', '_')
        .replace(/:/g, '-');
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeClient}_${safeProj}_${wibParts}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      setExportModalOpen(false);
    } catch {
      setErrorMsg('Gagal membuat file ZIP. Silakan coba lagi.');
    } finally {
      setExportingZip(false);
    }
  };

  // Cleanup object URL when preview closes
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const triggerUpload = (docTypeId: string) => {
    setErrorMsg(null);
    pendingDocTypeRef.current = docTypeId;
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const docTypeId = pendingDocTypeRef.current;
    if (!file || !docTypeId || !project) return;

    if (!isAllowedDocFile(file.name)) {
      setErrorMsg(`Format file tidak didukung. Gunakan: ${DOC_FORMAT_LABEL}.`);
      return;
    }
    if (file.size > MAX_DOC_FILE_BYTES) {
      setErrorMsg(`Ukuran file maksimal ${formatBytes(MAX_DOC_FILE_BYTES)}.`);
      return;
    }

    setErrorMsg(null);
    const ok = await requestConfirm({
      title: 'Unggah dokumen?',
      message: `File "${file.name}" (${formatBytes(file.size)}) akan disimpan ke proyek ${project.name}.`,
      confirmLabel: 'Unggah',
      tone: 'primary',
    });
    if (!ok) return;

    setUploadingTypeId(docTypeId);
    try {
      const id = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await saveDocBlob(id, file);
      addProjectDocument({
        id,
        projectId: project.id,
        docTypeId,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || 'application/octet-stream',
        uploadedById: currentUser.id,
        uploadedAt: new Date().toISOString(),
      });
    } catch {
      setErrorMsg('Gagal menyimpan dokumen di penyimpanan browser.');
    } finally {
      setUploadingTypeId(null);
    }
  };

  const handleDownload = async (doc: ProjectDocument) => {
    const blob = await loadDocBlob(doc.id);
    if (!blob) {
      setErrorMsg('File tidak ditemukan di penyimpanan lokal browser.');
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePreview = async (doc: ProjectDocument) => {
    setErrorMsg(null);
    const blob = await loadDocBlob(doc.id);
    if (!blob) {
      setErrorMsg('File tidak ditemukan di penyimpanan lokal browser.');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewText(null);
    setPreviewUrl(null);
    setPreviewDoc(doc);

    const ext = doc.fileName.split('.').pop()?.toLowerCase() ?? '';
    if (ext === 'csv' || ext === 'txt' || ext === 'md') {
      const text = await blob.text();
      setPreviewText(text);
    } else if (canPreviewInBrowser(doc.fileName)) {
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
    }
  };

  const closePreview = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setPreviewText(null);
    setPreviewDoc(null);
  };

  if (!project) return null;

  return (
    <div className="space-y-5">
      {/* Hidden shared file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={DOC_ACCEPT_ATTR}
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Top Back Navigation */}
      <button
        type="button"
        onClick={() => navigate('project', project.id)}
        style={{ color: 'var(--text-secondary)' }}
        className="inline-flex items-center gap-1.5 text-[13px] font-bold hover:text-[var(--text-primary)] cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to {project.name}</span>
      </button>

      {/* Header & Project Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <ClientBadge client={project.client} color={project.color} />
            <span
              className="px-2.5 py-0.5 rounded-full text-[11.5px] font-bold tabular-nums"
              style={{
                backgroundColor:
                  completedCount === totalCount
                    ? 'var(--success-bg)'
                    : 'var(--bg-surface-subtle)',
                color:
                  completedCount === totalCount
                    ? 'var(--success-text)'
                    : 'var(--text-secondary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {completedCount}/{totalCount} completed
            </span>
          </div>
          <h1 className="text-[28px] sm:text-[32px] font-extrabold tracking-tight leading-tight">
            Project Docs
          </h1>
          <p className="text-[13.5px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            Upload, kelola, dan periksa kelengkapan dokumen proyek ({DOC_FORMAT_LABEL})
          </p>
        </div>

        {/* Project Selector Pills + Export ZIP */}
        <div
          ref={docsProjIndicator.containerRef}
          data-tour="docs-project-switcher"
          className="relative flex flex-wrap items-center gap-1.5"
        >
          <SlidingPill rect={docsProjIndicator.rect} ready={docsProjIndicator.ready} />
          <button
            type="button"
            data-tour="docs-export-zip"
            onClick={openExportModal}
            disabled={filledDocTypes.length === 0}
            style={{
              backgroundColor: 'var(--bg-pill-active)',
              color: 'var(--text-pill-active)',
            }}
            className="relative z-10 h-8 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[12px] font-bold hover:opacity-90 disabled:opacity-40 cursor-pointer mr-1"
          >
            <Archive className="w-3.5 h-3.5" />
            <span>Export ZIP</span>
          </button>
          {projects.map((p) => {
            const active = p.id === project.id;
            const pDocCount = documents.filter((d) => d.projectId === p.id).length;
            return (
              <button
                key={p.id}
                type="button"
                data-sliding-active={active ? 'true' : undefined}
                onClick={() => navigate('docs', p.id)}
                style={
                  active
                    ? {
                        backgroundColor: 'transparent',
                        border: '1px solid transparent',
                        color: 'var(--text-pill-active)',
                      }
                    : {
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }
                }
                className="relative z-10 h-9 px-3.5 rounded-full inline-flex items-center gap-2 text-[12.5px] font-bold transition-colors cursor-pointer"
              >
                <ProjectDot color={p.color} size={8} />
                <span className="max-w-[160px] truncate">{p.client}</span>
                <span className="text-[11px] opacity-75 tabular-nums">
                  {pDocCount}/{totalCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Checklist Progress Card */}
      <section
        data-tour="docs-progress"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: 'var(--shadow-card)',
        }}
        className="p-5 rounded-[22px] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-1.5 flex-1">
          <div className="flex items-center justify-between text-[13px] font-bold">
            <span>Kelengkapan dokumen — {project.name}</span>
            <span className="tabular-nums">{completionPct}%</span>
          </div>
          <div
            className="w-full h-2.5 rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--bg-surface-muted)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${completionPct}%`,
                backgroundColor:
                  completedCount === totalCount
                    ? 'var(--success-solid)'
                    : 'var(--proj-blue-solid)',
              }}
            />
          </div>
        </div>
        <div
          className="text-[12.5px] font-semibold tabular-nums shrink-0"
          style={{ color: 'var(--text-secondary)' }}
        >
          {completedCount} terisi · {totalCount - completedCount} belum diunggah
        </div>
      </section>

      {errorMsg && (
        <div
          className="px-4 py-3 rounded-2xl text-[13px] font-bold flex items-center justify-between gap-2"
          style={{
            backgroundColor: 'var(--danger-bg)',
            color: 'var(--danger-text)',
          }}
        >
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="p-1 rounded-full cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 3 Grouped Document Checklists */}
      <div data-tour="docs-checklist" className="space-y-5">
        {DOC_GROUPS.map((group) => {
          const groupTypes = DOC_TYPES.filter((dt) => dt.group === group.id);
          const groupDone = groupTypes.filter((dt) => docsByType.has(dt.id)).length;

          return (
            <section
              key={group.id}
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                boxShadow: 'var(--shadow-card)',
              }}
              className="p-5 sm:p-6 rounded-[24px] space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[17px] font-extrabold tracking-tight">{group.label}</h2>
                  <p className="text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
                    {group.hint}
                  </p>
                </div>
                <span
                  className="px-2.5 py-1 rounded-full text-[12px] font-bold tabular-nums"
                  style={{
                    backgroundColor:
                      groupDone === groupTypes.length
                        ? 'var(--success-bg)'
                        : 'var(--bg-surface-subtle)',
                    color:
                      groupDone === groupTypes.length
                        ? 'var(--success-text)'
                        : 'var(--text-secondary)',
                  }}
                >
                  {groupDone}/{groupTypes.length}
                </span>
              </div>

              <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                {groupTypes.map((dt) => {
                  const fileDoc = fileDocsByType.get(dt.id);
                  const urlDoc = urlDocsByType.get(dt.id);
                  const isFilled = Boolean(fileDoc || urlDoc);
                  const isUploading = uploadingTypeId === dt.id;
                  const kind = fileDoc ? getDocFileKind(fileDoc.fileName) : null;
                  const kindMeta = kind ? DOC_KIND_META[kind] : null;
                  const KindIcon = kindMeta?.icon;
                  const fileUploader = fileDoc
                    ? peopleMap.get(fileDoc.uploadedById) ?? currentUser
                    : null;

                  return (
                    <div
                      key={dt.id}
                      className="py-3.5 first:pt-1 last:pb-1 flex flex-col md:flex-row md:items-center justify-between gap-3"
                    >
                      {/* Left: Checkmark status + Doc title */}
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <span
                          aria-label={isFilled ? 'Sudah terisi' : 'Belum terisi'}
                          style={{
                            backgroundColor: isFilled
                              ? 'var(--success-solid)'
                              : 'transparent',
                            border: isFilled
                              ? '1.5px solid var(--success-solid)'
                              : '1.5px solid var(--border-strong)',
                            color: '#FFFFFF',
                          }}
                          className="mt-0.5 w-6 h-6 rounded-full inline-flex items-center justify-center shrink-0 transition-colors"
                        >
                          {isFilled && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[14.5px] font-extrabold">{dt.label}</span>
                            {isFilled ? (
                              <span
                                className="px-2 py-0.5 rounded-full text-[10.5px] font-bold"
                                style={{
                                  backgroundColor: 'var(--success-bg)',
                                  color: 'var(--success-text)',
                                }}
                              >
                                Terisi
                              </span>
                            ) : (
                              <span
                                className="px-2 py-0.5 rounded-full text-[10.5px] font-semibold"
                                style={{
                                  backgroundColor: 'var(--bg-surface-subtle)',
                                  color: 'var(--text-muted)',
                                }}
                              >
                                Belum diunggah
                              </span>
                            )}
                          </div>

                          {isFilled ? (
                            <div className="space-y-1 mt-1">
                              {fileDoc && kindMeta && KindIcon && (
                                <div
                                  className="flex flex-wrap items-center gap-2 text-[12px] font-medium"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  <span
                                    className="inline-flex items-center gap-1.5 font-bold"
                                    style={{ color: kindMeta.color }}
                                  >
                                    <KindIcon className="w-3.5 h-3.5" />
                                    <span>{fileDoc.fileName}</span>
                                  </span>
                                  <span>·</span>
                                  <span className="tabular-nums">{formatBytes(fileDoc.fileSize)}</span>
                                  {fileUploader && (
                                    <>
                                      <span>·</span>
                                      <span className="inline-flex items-center gap-1">
                                        <Avatar person={fileUploader} size="xs" />
                                        <span>{fileUploader.firstName}</span>
                                      </span>
                                    </>
                                  )}
                                  <span>·</span>
                                  <span>
                                    {new Date(fileDoc.uploadedAt).toLocaleDateString('id-ID', {
                                      day: 'numeric',
                                      month: 'short',
                                      year: 'numeric',
                                    })}
                                  </span>
                                </div>
                              )}
                              {urlDoc && urlDoc.externalUrl && (
                                <div
                                  className="flex flex-wrap items-center gap-2 text-[12px] font-medium"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  <a
                                    href={urlDoc.externalUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 font-bold hover:underline"
                                    style={{ color: 'var(--proj-blue-text)' }}
                                  >
                                    <Link2 className="w-3.5 h-3.5" />
                                    <span>{urlDoc.fileName}</span>
                                  </a>
                                  <span>·</span>
                                  <span>
                                    {new Date(urlDoc.uploadedAt).toLocaleDateString('id-ID', {
                                      day: 'numeric',
                                      month: 'short',
                                      year: 'numeric',
                                    })}
                                  </span>
                                </div>
                              )}
                            </div>
                          ) : (
                            <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                              {dt.hint}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Right: Actions (Supports BOTH File & URL simultaneously) */}
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0 pl-9 md:pl-0">
                        {urlDoc && urlDoc.externalUrl ? (
                          <>
                            <a
                              href={urlDoc.externalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                backgroundColor: 'var(--proj-blue-soft)',
                                color: 'var(--proj-blue-text)',
                              }}
                              className="h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-[12px] font-bold hover:opacity-90"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Open URL</span>
                            </a>
                            <button
                              type="button"
                              onClick={() => openUrlModal(dt.id, dt.label, urlDoc)}
                              title="Edit URL"
                              style={{
                                backgroundColor: 'var(--bg-surface-subtle)',
                                border: '1px solid var(--border-subtle)',
                              }}
                              className="h-8 px-2.5 rounded-full inline-flex items-center gap-1 text-[12px] font-bold hover:border-[var(--border-strong)] cursor-pointer"
                            >
                              <Link2 className="w-3.5 h-3.5" />
                              <span>Edit URL</span>
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const ok = await requestConfirm({
                                  title: 'Hapus link URL?',
                                  message: `Link "${urlDoc.fileName}" akan dihapus dari ${dt.label}.`,
                                  confirmLabel: 'Hapus URL',
                                  tone: 'danger',
                                });
                                if (ok) removeProjectDocument(urlDoc.id);
                              }}
                              aria-label={`Delete URL ${urlDoc.fileName}`}
                              title="Delete URL"
                              style={{
                                backgroundColor: 'var(--danger-bg)',
                                color: 'var(--danger-text)',
                              }}
                              className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:opacity-90 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openUrlModal(dt.id, dt.label)}
                            style={{
                              backgroundColor: 'var(--bg-surface-subtle)',
                              border: '1px solid var(--border-subtle)',
                              color: 'var(--text-primary)',
                            }}
                            className="h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-[12px] font-bold hover:border-[var(--border-strong)] cursor-pointer"
                          >
                            <Link2 className="w-3.5 h-3.5" />
                            <span>Add URL</span>
                          </button>
                        )}

                        {fileDoc ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handlePreview(fileDoc)}
                              style={{
                                backgroundColor: 'var(--bg-surface-subtle)',
                                border: '1px solid var(--border-subtle)',
                              }}
                              className="h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-[12px] font-bold hover:border-[var(--border-strong)] cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownload(fileDoc)}
                              aria-label={`Download ${fileDoc.fileName}`}
                              title="Download file"
                              style={{
                                backgroundColor: 'var(--bg-surface-subtle)',
                                border: '1px solid var(--border-subtle)',
                              }}
                              className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:border-[var(--border-strong)] cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => triggerUpload(dt.id)}
                              disabled={isUploading}
                              style={{
                                backgroundColor: 'var(--bg-surface-subtle)',
                                border: '1px solid var(--border-subtle)',
                              }}
                              className="h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-[12px] font-bold hover:border-[var(--border-strong)] cursor-pointer"
                            >
                              <FileUp className="w-3.5 h-3.5" />
                              <span>Replace</span>
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const ok = await requestConfirm({
                                  title: 'Hapus file dokumen?',
                                  message: `File "${fileDoc.fileName}" akan dihapus dari ${dt.label}.`,
                                  confirmLabel: 'Hapus file',
                                  tone: 'danger',
                                });
                                if (ok) removeProjectDocument(fileDoc.id);
                              }}
                              aria-label={`Delete file ${fileDoc.fileName}`}
                              title="Delete file"
                              style={{
                                backgroundColor: 'var(--danger-bg)',
                                color: 'var(--danger-text)',
                              }}
                              className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:opacity-90 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => triggerUpload(dt.id)}
                            disabled={isUploading}
                            style={{
                              backgroundColor: 'var(--bg-pill-active)',
                              color: 'var(--text-pill-active)',
                            }}
                            className="h-8 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[12px] font-bold hover:opacity-90 cursor-pointer"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>{isUploading ? 'Uploading...' : 'Upload'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Document Preview Modal */}
      <ModalDialog
        open={Boolean(previewDoc)}
        onClose={closePreview}
        ariaLabel={previewDoc ? `Preview ${previewDoc.fileName}` : 'Document preview'}
        maxWidthClass="max-w-[820px]"
      >
        {previewDoc && (
          <div className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-[17px] font-extrabold truncate">{previewDoc.fileName}</h2>
                <p className="text-[12px] tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  {formatBytes(previewDoc.fileSize)} · {DOC_KIND_META[getDocFileKind(previewDoc.fileName)].label}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleDownload(previewDoc)}
                  style={{
                    backgroundColor: 'var(--bg-pill-active)',
                    color: 'var(--text-pill-active)',
                  }}
                  className="h-8 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[12px] font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={closePreview}
                  aria-label="Close preview"
                  className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              className="rounded-2xl overflow-hidden flex items-center justify-center min-h-[280px] max-h-[68dvh]"
              style={{
                backgroundColor: 'var(--bg-surface-subtle)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {previewUrl && getDocFileKind(previewDoc.fileName) === 'image' ? (
                <img
                  src={previewUrl}
                  alt={previewDoc.fileName}
                  className="max-h-[66dvh] w-auto object-contain"
                />
              ) : previewUrl && getDocFileKind(previewDoc.fileName) === 'pdf' ? (
                <iframe
                  src={previewUrl}
                  title={previewDoc.fileName}
                  className="w-full h-[66dvh] border-0"
                />
              ) : previewText !== null ? (
                <pre className="w-full h-[60dvh] overflow-auto p-4 text-[12.5px] leading-relaxed whitespace-pre-wrap">
                  {previewText}
                </pre>
              ) : (
                <div className="p-8 text-center space-y-3">
                  <p className="text-[14px] font-bold">
                    Pratinjau langsung tidak tersedia untuk file{' '}
                    {DOC_KIND_META[getDocFileKind(previewDoc.fileName)].label}.
                  </p>
                  <p className="text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
                    Klik tombol Download di atas untuk membuka dokumen dengan Microsoft Office / aplikasi lokal Anda.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Export Docs & URLs ZIP Modal */}
      <ModalDialog
        open={exportModalOpen}
        onClose={() => !exportingZip && setExportModalOpen(false)}
        labelledBy="export-zip-modal-title"
        maxWidthClass="max-w-[500px]"
      >
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 id="export-zip-modal-title" className="text-[17px] font-extrabold tracking-tight">
                Export Docs & URL (ZIP)
              </h2>
              <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Pilih dokumen yang ingin dimasukkan ke dalam arsip ZIP ({project.name})
              </p>
            </div>
            <button
              type="button"
              onClick={() => !exportingZip && setExportModalOpen(false)}
              aria-label="Close export modal"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Select All Toggle */}
          <label
            className="flex items-center justify-between p-3 rounded-xl cursor-pointer"
            style={{
              backgroundColor: 'var(--bg-surface-subtle)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <span className="inline-flex items-center gap-2.5 text-[13px] font-extrabold">
              <input
                type="checkbox"
                checked={
                  filledDocTypes.length > 0 &&
                  exportSelectedTypes.length === filledDocTypes.length
                }
                onChange={(e) => {
                  if (e.target.checked) {
                    setExportSelectedTypes(filledDocTypes.map((dt) => dt.id));
                  } else {
                    setExportSelectedTypes([]);
                  }
                }}
                className="w-4 h-4 accent-[#4DC28D] cursor-pointer"
              />
              <span>Pilih Semua ({filledDocTypes.length} dokumen terisi)</span>
            </span>
            <span className="text-[11.5px] font-bold" style={{ color: 'var(--text-secondary)' }}>
              {exportSelectedTypes.length} dipilih
            </span>
          </label>

          {/* Checklist of Filled Docs */}
          <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
            {filledDocTypes.map((dt) => {
              const fDoc = fileDocsByType.get(dt.id);
              const uDoc = urlDocsByType.get(dt.id);
              const checked = exportSelectedTypes.includes(dt.id);
              return (
                <label
                  key={dt.id}
                  style={{
                    backgroundColor: checked ? 'var(--bg-surface-subtle)' : 'transparent',
                    border: '1px solid var(--border-subtle)',
                  }}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl cursor-pointer hover:border-[var(--border-strong)]"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleExportType(dt.id)}
                      className="w-4 h-4 accent-[#4DC28D] shrink-0 cursor-pointer"
                    />
                    <span className="text-[13px] font-bold truncate">{dt.label}</span>
                  </span>
                  <span className="flex items-center gap-1 shrink-0">
                    {fDoc && (
                      <span
                        className="px-2 py-0.5 rounded-full text-[10.5px] font-bold"
                        style={{
                          backgroundColor: 'var(--success-bg)',
                          color: 'var(--success-text)',
                        }}
                      >
                        File
                      </span>
                    )}
                    {uDoc && (
                      <span
                        className="px-2 py-0.5 rounded-full text-[10.5px] font-bold"
                        style={{
                          backgroundColor: 'var(--proj-blue-soft)',
                          color: 'var(--proj-blue-text)',
                        }}
                      >
                        URL
                      </span>
                    )}
                  </span>
                </label>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
            <button
              type="button"
              onClick={() => !exportingZip && setExportModalOpen(false)}
              style={{ border: '1px solid var(--border-subtle)' }}
              className="h-9 px-4 rounded-full text-[12.5px] font-bold hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={exportSelectedTypes.length === 0 || exportingZip}
              onClick={() => void handleExportZip()}
              style={{
                backgroundColor: 'var(--bg-pill-active)',
                color: 'var(--text-pill-active)',
              }}
              className="h-9 px-4 rounded-full inline-flex items-center gap-1.5 text-[12.5px] font-extrabold hover:opacity-90 disabled:opacity-45 cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>
                {exportingZip
                  ? 'Membuat ZIP...'
                  : `Export ZIP (${exportSelectedTypes.length})`}
              </span>
            </button>
          </div>
        </div>
      </ModalDialog>

      {/* Add / Edit Document URL Modal */}
      <ModalDialog
        open={urlModal.open}
        onClose={() => setUrlModal({ open: false, docTypeId: '', docLabel: '' })}
        labelledBy="doc-url-modal-title"
        maxWidthClass="max-w-[460px]"
      >
        <form onSubmit={handleSaveUrl} className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 id="doc-url-modal-title" className="text-[17px] font-extrabold tracking-tight">
                Link URL — {urlModal.docLabel}
              </h2>
              <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Tempelkan link Google Docs, Sheets, Figma, Notion, atau Drive
              </p>
            </div>
            <button
              type="button"
              onClick={() => setUrlModal({ open: false, docTypeId: '', docLabel: '' })}
              aria-label="Close URL modal"
              className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <label htmlFor="doc-url-input" className="block text-[12.5px] font-bold mb-1.5">
              URL Dokumen
            </label>
            <input
              id="doc-url-input"
              type="url"
              required
              autoFocus
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://docs.google.com/document/d/..."
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-strong)',
              }}
              className="w-full h-10 px-3.5 rounded-xl text-[13.5px] font-medium outline-none"
            />
          </div>

          <div>
            <label htmlFor="doc-url-title" className="block text-[12.5px] font-bold mb-1.5">
              Nama / Label <span className="font-normal" style={{ color: 'var(--text-muted)' }}>optional</span>
            </label>
            <input
              id="doc-url-title"
              type="text"
              value={urlTitle}
              onChange={(e) => setUrlTitle(e.target.value)}
              placeholder="Contoh: PRD v2.1 (Google Docs)"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-strong)',
              }}
              className="w-full h-10 px-3.5 rounded-xl text-[13.5px] font-medium outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setUrlModal({ open: false, docTypeId: '', docLabel: '' })}
              style={{ border: '1px solid var(--border-subtle)' }}
              className="h-9 px-4 rounded-full text-[12.5px] font-bold hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              style={{
                backgroundColor: 'var(--bg-pill-active)',
                color: 'var(--text-pill-active)',
              }}
              className="h-9 px-4 rounded-full text-[12.5px] font-bold hover:opacity-90 cursor-pointer"
            >
              Simpan URL
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
