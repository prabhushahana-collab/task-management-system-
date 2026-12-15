import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { Task, TaskInput, TaskPriority, TaskStatus } from '../types';
import { PRESET_CATEGORIES, TASK_PRIORITIES, TASK_STATUSES } from '../utils/taskHelpers';
import { extractApiError } from '../services/api';

interface TaskFormProps {
  initialTask?: Task | null;
  defaultPriority?: TaskPriority;
  defaultStatus?: TaskStatus;
  submitLabel?: string;
  onSubmit: (payload: TaskInput) => Promise<void>;
  onCancel: () => void;
}

export function TaskForm({
  initialTask,
  defaultPriority = 'Medium',
  defaultStatus = 'To Do',
  submitLabel,
  onSubmit,
  onCancel,
}: TaskFormProps) {
  const [title, setTitle] = useState(initialTask?.title || '');
  const [description, setDescription] = useState(initialTask?.description || '');
  const [priority, setPriority] = useState<TaskPriority>(
    initialTask?.priority || defaultPriority
  );
  const [status, setStatus] = useState<TaskStatus>(initialTask?.status || defaultStatus);
  const [category, setCategory] = useState(initialTask?.category || 'General');
  const [dueDate, setDueDate] = useState(initialTask?.due_date || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setTitle(initialTask?.title || '');
    setDescription(initialTask?.description || '');
    setPriority(initialTask?.priority || defaultPriority);
    setStatus(initialTask?.status || defaultStatus);
    setCategory(initialTask?.category || 'General');
    setDueDate(initialTask?.due_date || '');
    setError(null);
    setFieldErrors({});
  }, [initialTask, defaultPriority, defaultStatus]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!title.trim()) {
      nextErrors.title = 'Please enter a task title.';
    } else if (title.trim().length > 160) {
      nextErrors.title = 'Title must be 160 characters or fewer.';
    }
    if (description.trim().length > 2000) {
      nextErrors.description = 'Description must be 2000 characters or fewer.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        priority,
        status,
        category: category.trim() || 'General',
        due_date: dueDate ? dueDate : null,
      });
    } catch (err) {
      const apiErr = extractApiError(err);
      setError(apiErr.message);
      if (apiErr.fieldErrors) {
        setFieldErrors(apiErr.fieldErrors);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      <div>
        <label
          htmlFor="task-title"
          className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
        >
          Task title <span className="text-rose-500">*</span>
        </label>
        <input
          id="task-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., Finalize Q4 product release checklist"
          maxLength={160}
          required
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
        />
        {fieldErrors.title && (
          <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{fieldErrors.title}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="task-description"
          className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
        >
          Description
        </label>
        <textarea
          id="task-description"
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Outline deliverables, context, or acceptance criteria..."
          maxLength={2000}
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors resize-y"
        />
        {fieldErrors.description && (
          <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
            {fieldErrors.description}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="task-priority"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Priority
          </label>
          <select
            id="task-priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
          >
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="task-status"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Status
          </label>
          <select
            id="task-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as TaskStatus)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
          >
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="task-category"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Category
          </label>
          <input
            id="task-category"
            type="text"
            list="taskflow-categories"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="General, Engineering, Design..."
            maxLength={40}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors"
          />
          <datalist id="taskflow-categories">
            {PRESET_CATEGORIES.map((cat) => (
              <option key={cat} value={cat} />
            ))}
          </datalist>
        </div>

        <div>
          <label
            htmlFor="task-due-date"
            className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Due date
          </label>
          <input
            id="task-due-date"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1120] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-colors tabular-nums"
          />
          {fieldErrors.due_date && (
            <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
              {fieldErrors.due_date}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition-colors whitespace-nowrap"
        >
          {submitting
            ? initialTask
              ? 'Saving...'
              : 'Creating...'
            : submitLabel || (initialTask ? 'Save Changes' : 'Create Task')}
        </button>
      </div>
    </form>
  );
}

interface TaskModalProps {
  open: boolean;
  task?: Task | null;
  defaultPriority?: TaskPriority;
  defaultStatus?: TaskStatus;
  onSubmit: (payload: TaskInput) => Promise<void>;
  onClose: () => void;
}

export function TaskModal({
  open,
  task,
  defaultPriority,
  defaultStatus,
  onSubmit,
  onClose,
}: TaskModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="task-modal-title"
    >
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 shadow-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2
              id="task-modal-title"
              className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              {task ? 'Edit Task' : 'Create New Task'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {task
                ? 'Update task details, priority, or deadline.'
                : 'Add a task to your workspace and track its progress.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <TaskForm
          initialTask={task}
          defaultPriority={defaultPriority}
          defaultStatus={defaultStatus}
          onSubmit={onSubmit}
          onCancel={onClose}
        />
      </div>
    </div>
  );
}
