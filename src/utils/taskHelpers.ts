import type { TaskPriority, TaskStatus } from '../types';

export const PRESET_CATEGORIES = [
  'General',
  'Engineering',
  'Design',
  'Product',
  'Marketing',
  'Operations',
  'Personal',
];

export const TASK_PRIORITIES: TaskPriority[] = ['Low', 'Medium', 'High'];
export const TASK_STATUSES: TaskStatus[] = ['To Do', 'In Progress', 'Completed'];

export function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function isTaskOverdue(dueDate: string | null, status: TaskStatus): boolean {
  if (!dueDate || status === 'Completed') return false;
  return dueDate < getTodayIso();
}

export function isDueSoon(dueDate: string | null, status: TaskStatus): boolean {
  if (!dueDate || status === 'Completed') return false;
  const today = getTodayIso();
  if (dueDate < today) return false;
  const dueTime = new Date(`${dueDate}T00:00:00Z`).getTime();
  const todayTime = new Date(`${today}T00:00:00Z`).getTime();
  const diffDays = (dueTime - todayTime) / (1000 * 60 * 60 * 24);
  return diffDays <= 3;
}

export function formatShortDate(isoDate: string | null): string {
  if (!isoDate) return 'No due date';
  const datePart = isoDate.slice(0, 10);
  const parsed = new Date(`${datePart}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeDue(dueDate: string | null, status: TaskStatus): {
  label: string;
  tone: 'overdue' | 'soon' | 'normal' | 'done';
} {
  if (!dueDate) {
    return { label: 'No due date', tone: 'normal' };
  }
  if (status === 'Completed') {
    return { label: `Completed · Due ${formatShortDate(dueDate)}`, tone: 'done' };
  }
  const today = getTodayIso();
  const dueTime = new Date(`${dueDate}T00:00:00Z`).getTime();
  const todayTime = new Date(`${today}T00:00:00Z`).getTime();
  const diffDays = Math.round((dueTime - todayTime) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    const overdueDays = Math.abs(diffDays);
    return {
      label: `Overdue by ${overdueDays} ${overdueDays === 1 ? 'day' : 'days'}`,
      tone: 'overdue',
    };
  }
  if (diffDays === 0) {
    return { label: 'Due today', tone: 'soon' };
  }
  if (diffDays === 1) {
    return { label: 'Due tomorrow', tone: 'soon' };
  }
  if (diffDays <= 3) {
    return { label: `Due in ${diffDays} days`, tone: 'soon' };
  }
  return { label: `Due ${formatShortDate(dueDate)}`, tone: 'normal' };
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function priorityTextClass(priority: TaskPriority): string {
  switch (priority) {
    case 'High':
      return 'text-rose-600 dark:text-rose-400 font-medium';
    case 'Medium':
      return 'text-amber-600 dark:text-amber-400 font-medium';
    case 'Low':
      return 'text-slate-600 dark:text-slate-400 font-medium';
  }
}

export function statusTextClass(status: TaskStatus): string {
  switch (status) {
    case 'Completed':
      return 'text-emerald-600 dark:text-emerald-400 font-medium';
    case 'In Progress':
      return 'text-indigo-600 dark:text-indigo-400 font-medium';
    case 'To Do':
      return 'text-slate-600 dark:text-slate-400 font-medium';
  }
}
