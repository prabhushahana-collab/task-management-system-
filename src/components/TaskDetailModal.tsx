import React, { useEffect } from 'react';
import { Calendar, Edit3, Trash2, X } from 'lucide-react';
import type { Task, TaskStatus } from '../types';
import {
  formatRelativeDue,
  formatShortDate,
  priorityTextClass,
  statusTextClass,
  TASK_STATUSES,
} from '../utils/taskHelpers';

interface TaskDetailModalProps {
  task: Task | null;
  onClose: () => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onStatusChange: (task: Task, status: TaskStatus) => void;
}

export function TaskDetailModal({
  task,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
}: TaskDetailModalProps) {
  useEffect(() => {
    if (!task) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [task, onClose]);

  if (!task) return null;

  const dueInfo = formatRelativeDue(task.due_date, task.status);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-detail-title"
    >
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{task.category}</span>
              <span aria-hidden="true">·</span>
              <span className={priorityTextClass(task.priority)}>{task.priority} priority</span>
              <span aria-hidden="true">·</span>
              <span className={statusTextClass(task.status)}>{task.status}</span>
            </div>
            <h2
              id="task-detail-title"
              className="mt-2 font-display text-xl font-semibold text-slate-900 dark:text-slate-100 leading-snug"
            >
              {task.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="py-5 space-y-5">
          <div>
            <h3 className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
              Description
            </h3>
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
              {task.description || 'No description added for this task.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800/80 text-sm">
            <div>
              <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                Deadline
              </span>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-slate-400 shrink-0" />
                <span
                  className={
                    dueInfo.tone === 'overdue'
                      ? 'text-rose-600 dark:text-rose-400 font-medium tabular-nums'
                      : dueInfo.tone === 'soon'
                        ? 'text-amber-600 dark:text-amber-400 font-medium tabular-nums'
                        : 'text-slate-700 dark:text-slate-300 tabular-nums'
                  }
                >
                  {dueInfo.label}
                </span>
              </div>
            </div>

            <div>
              <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                Timeline
              </span>
              <p className="text-slate-700 dark:text-slate-300 tabular-nums">
                Created {formatShortDate(task.created_at)}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80">
            <span className="block text-xs text-slate-500 dark:text-slate-400 mb-2">
              Move status
            </span>
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
              {TASK_STATUSES.map((statusOption) => (
                <button
                  key={statusOption}
                  type="button"
                  onClick={() => onStatusChange(task, statusOption)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    task.status === statusOption
                      ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {statusOption}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => onDelete(task)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors whitespace-nowrap"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => onEdit(task)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
            >
              <Edit3 className="h-4 w-4" />
              Edit Task
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
