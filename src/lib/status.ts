import type { ComponentType } from 'react';
import {
  CircleDashed,
  Check,
  Loader,
  PencilLine,
  ShieldCheck,
} from 'lucide-react';
import type { TaskStatus } from './types';

export const TASK_STATUS_ORDER: TaskStatus[] = [
  'todo',
  'in_progress',
  'approval',
  'revision',
  'done',
];

export interface TaskStatusMeta {
  id: TaskStatus;
  label: string;
  icon: ComponentType<{ className?: string }>;
  /** Solid background when this status is selected / used as a badge */
  solid: string;
  /** Readable text color on top of `solid` */
  fg: string;
}

export const TASK_STATUS_META: Record<TaskStatus, TaskStatusMeta> = {
  todo: {
    id: 'todo',
    label: "To do's",
    icon: CircleDashed,
    solid: 'var(--bg-pill-active)',
    fg: 'var(--text-pill-active)',
  },
  in_progress: {
    id: 'in_progress',
    label: 'In progress',
    icon: Loader,
    solid: '#72A8FF',
    fg: '#0C182C',
  },
  approval: {
    id: 'approval',
    label: 'Approval',
    icon: ShieldCheck,
    solid: '#B589FA',
    fg: '#1A0A33',
  },
  revision: {
    id: 'revision',
    label: 'Revision',
    icon: PencilLine,
    solid: '#F7904E',
    fg: '#200D04',
  },
  done: {
    id: 'done',
    label: 'Done',
    icon: Check,
    solid: 'var(--success-solid)',
    fg: '#FFFFFF',
  },
};

export const TASK_STATUS_LIST: TaskStatusMeta[] = TASK_STATUS_ORDER.map(
  (id) => TASK_STATUS_META[id]
);

/** Tasks that are being worked on or waiting on review (not todo, not done). */
export function isActiveStatus(status: TaskStatus): boolean {
  return status === 'in_progress' || status === 'approval' || status === 'revision';
}
