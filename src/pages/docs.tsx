import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  Eye,
  FileUp,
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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploadingTypeId, setUploadingTypeId] = useState<string | null>(null);

  // Preview Modal State
  const [previewDoc, setPreviewDoc] = useState<ProjectDocument | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewText, setPreviewText] = useState<string | null>(null);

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

  const docsByType = useMemo(() => {
    const map = new Map<string, ProjectDocument>();
    for (const d of projectDocs) {
      map.set(d.docTypeId, d);
    }
    return map;
  }, [projectDocs]);

  const completedCount = DOC_TYPES.filter((dt) => docsByType.has(dt.id)).length;
  const totalCount = DOC_TYPES.length;
  const completionPct = Math.round((completedCount / totalCount) * 100);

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

        {/* Project Selector Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {projects.map((p) => {
            const active = p.id === project.id;
            const pDocCount = documents.filter((d) => d.projectId === p.id).length;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => navigate('docs', p.id)}
                style={
                  active
                    ? {
                        backgroundColor: 'var(--bg-pill-active)',
                        color: 'var(--text-pill-active)',
                      }
                    : {
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                        color: 'var(--text-primary)',
                      }
                }
                className="h-9 px-3.5 rounded-full inline-flex items-center gap-2 text-[12.5px] font-bold transition-colors cursor-pointer"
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
      <div className="space-y-5">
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
                  const uploaded = docsByType.get(dt.id);
                  const isUploading = uploadingTypeId === dt.id;
                  const kind = uploaded ? getDocFileKind(uploaded.fileName) : null;
                  const kindMeta = kind ? DOC_KIND_META[kind] : null;
                  const KindIcon = kindMeta?.icon;
                  const uploader = uploaded
                    ? peopleMap.get(uploaded.uploadedById) ?? currentUser
                    : null;

                  return (
                    <div
                      key={dt.id}
                      className="py-3.5 first:pt-1 last:pb-1 flex flex-col md:flex-row md:items-center justify-between gap-3"
                    >
                      {/* Left: Checkmark status + Doc title */}
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <span
                          aria-label={uploaded ? 'Sudah terisi' : 'Belum terisi'}
                          style={{
                            backgroundColor: uploaded
                              ? 'var(--success-solid)'
                              : 'transparent',
                            border: uploaded
                              ? '1.5px solid var(--success-solid)'
                              : '1.5px solid var(--border-strong)',
                            color: '#FFFFFF',
                          }}
                          className="mt-0.5 w-6 h-6 rounded-full inline-flex items-center justify-center shrink-0 transition-colors"
                        >
                          {uploaded && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[14.5px] font-extrabold">{dt.label}</span>
                            {uploaded ? (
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

                          {uploaded && kindMeta && KindIcon ? (
                            <div
                              className="flex flex-wrap items-center gap-2 mt-1 text-[12px] font-medium"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              <span
                                className="inline-flex items-center gap-1.5 font-bold"
                                style={{ color: kindMeta.color }}
                              >
                                <KindIcon className="w-3.5 h-3.5" />
                                <span>{uploaded.fileName}</span>
                              </span>
                              <span>·</span>
                              <span className="tabular-nums">{formatBytes(uploaded.fileSize)}</span>
                              {uploader && (
                                <>
                                  <span>·</span>
                                  <span className="inline-flex items-center gap-1">
                                    <Avatar person={uploader} size="xs" />
                                    <span>{uploader.firstName}</span>
                                  </span>
                                </>
                              )}
                              <span>·</span>
                              <span>
                                {new Date(uploaded.uploadedAt).toLocaleDateString('id-ID', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </span>
                            </div>
                          ) : (
                            <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                              {dt.hint}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Right: Actions */}
                      <div className="flex items-center gap-1.5 shrink-0 pl-9 md:pl-0">
                        {uploaded ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handlePreview(uploaded)}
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
                              onClick={() => handleDownload(uploaded)}
                              aria-label={`Download ${uploaded.fileName}`}
                              title="Download"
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
                                  title: 'Hapus dokumen ini?',
                                  message: `File "${uploaded.fileName}" akan dihapus dari proyek ${project.name}.`,
                                  confirmLabel: 'Hapus dokumen',
                                  tone: 'danger',
                                });
                                if (ok) removeProjectDocument(uploaded.id);
                              }}
                              aria-label={`Delete ${uploaded.fileName}`}
                              title="Delete"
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
    </div>
  );
}
