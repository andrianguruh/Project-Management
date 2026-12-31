import {
  File as FileIcon,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Presentation,
} from 'lucide-react';
import type { ComponentType } from 'react';

export interface DocTypeDef {
  id: string;
  label: string;
  hint: string;
  group: 'commercial' | 'planning' | 'delivery';
}

export const DOC_GROUPS: { id: DocTypeDef['group']; label: string; hint: string }[] = [
  {
    id: 'commercial',
    label: 'Client & Commercial',
    hint: 'Kebutuhan klien, lingkup, kontrak, dan penawaran',
  },
  {
    id: 'planning',
    label: 'Planning & Requirements',
    hint: 'Perencanaan internal, kebutuhan produk, dan alur aplikasi',
  },
  {
    id: 'delivery',
    label: 'Delivery & Handover',
    hint: 'Pengujian, serah terima, panduan, dan pelaporan',
  },
];

export const DOC_TYPES: DocTypeDef[] = [
  { id: 'client-brief', label: 'Client Brief', hint: 'Brief awal dari klien', group: 'commercial' },
  { id: 'scope-of-work', label: 'Scope Of Work', hint: 'Lingkup pekerjaan yang disepakati', group: 'commercial' },
  { id: 'contract-nda', label: 'Contract Agreement & NDA', hint: 'Perjanjian kerja sama dan kerahasiaan', group: 'commercial' },
  { id: 'quotation', label: 'Quotation', hint: 'Penawaran harga ke klien', group: 'commercial' },
  { id: 'internal-brief', label: 'Internal Brief', hint: 'Brief untuk tim internal', group: 'planning' },
  { id: 'project-charter', label: 'Project Charter', hint: 'Tujuan, stakeholder, dan batasan proyek', group: 'planning' },
  { id: 'timeline', label: 'Timeline', hint: 'Jadwal dan milestone proyek', group: 'planning' },
  { id: 'prd', label: 'PRD', hint: 'Product Requirements Document', group: 'planning' },
  { id: 'brd', label: 'BRD', hint: 'Business Requirements Document', group: 'planning' },
  { id: 'flow-apps', label: 'Flow / Step Apps', hint: 'Alur dan langkah penggunaan aplikasi', group: 'planning' },
  { id: 'uat', label: 'UAT', hint: 'User Acceptance Test', group: 'delivery' },
  { id: 'bast', label: 'BAST', hint: 'Berita Acara Serah Terima', group: 'delivery' },
  { id: 'user-manual', label: 'User Manual', hint: 'Panduan penggunaan untuk klien', group: 'delivery' },
  { id: 'report', label: 'Weekly / Monthly Report', hint: 'Laporan progres berkala', group: 'delivery' },
];

export const DOC_TYPE_MAP = new Map(DOC_TYPES.map((d) => [d.id, d]));

export const MAX_DOC_FILE_BYTES = 30 * 1024 * 1024;

const ALLOWED_EXTENSIONS = [
  'xlsx', 'xls', 'csv',
  'docx', 'doc',
  'pptx', 'ppt',
  'pdf',
  'png', 'jpg', 'jpeg', 'gif', 'webp',
  'txt', 'md',
];

export const DOC_ACCEPT_ATTR = ALLOWED_EXTENSIONS.map((e) => `.${e}`).join(',');
export const DOC_FORMAT_LABEL = 'Excel, Word, PowerPoint, PDF, Image';

export type DocFileKind = 'excel' | 'word' | 'ppt' | 'pdf' | 'image' | 'text' | 'other';

function extOf(name: string): string {
  const i = name.lastIndexOf('.');
  return i >= 0 ? name.slice(i + 1).toLowerCase() : '';
}

export function isAllowedDocFile(name: string): boolean {
  return ALLOWED_EXTENSIONS.includes(extOf(name));
}

export function getDocFileKind(name: string): DocFileKind {
  const ext = extOf(name);
  if (['xlsx', 'xls', 'csv'].includes(ext)) return 'excel';
  if (['docx', 'doc'].includes(ext)) return 'word';
  if (['pptx', 'ppt'].includes(ext)) return 'ppt';
  if (ext === 'pdf') return 'pdf';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext)) return 'image';
  if (['txt', 'md', 'csv'].includes(ext)) return 'text';
  return 'other';
}

/** Kinds the browser can show inline without extra libraries. */
export function canPreviewInBrowser(name: string): boolean {
  const ext = extOf(name);
  const kind = getDocFileKind(name);
  return kind === 'image' || kind === 'pdf' || ext === 'csv' || ext === 'txt' || ext === 'md';
}

export const DOC_KIND_META: Record<
  DocFileKind,
  { label: string; color: string; icon: ComponentType<{ className?: string }> }
> = {
  excel: { label: 'Excel', color: '#2E9E6B', icon: FileSpreadsheet },
  word: { label: 'Word', color: '#4C7BF4', icon: FileText },
  ppt: { label: 'PowerPoint', color: '#F4833B', icon: Presentation },
  pdf: { label: 'PDF', color: '#E5484D', icon: FileText },
  image: { label: 'Image', color: '#A876F5', icon: ImageIcon },
  text: { label: 'Text', color: '#7C8091', icon: FileText },
  other: { label: 'File', color: '#7C8091', icon: FileIcon },
};

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
