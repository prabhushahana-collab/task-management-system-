import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Edit3,
  GripVertical,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { TaskModal } from '../components/TaskModal';
import { TaskDetailModal } from '../components/TaskDetailModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError, tasksApi } from '../services/api';
import type { Task, TaskInput, TaskStatus } from '../types';
import {
  formatRelativeDue,
  priorityTextClass,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '../utils/taskHelpers';

const COLUMNS: { status: TaskStatus; subtitle: string }[] = [
  { status: 'To Do', subtitle: 'Planned and queued work' },
  { status: 'In Progress', subtitle: 'Currently underway' },
  { status: 'Completed', subtitle: 'Finished and verified' },
];

export function KanbanBoardPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');

  const [draggedTaskId, setDraggedTaskId] = useState<number | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [modalDefaultStatus, setModalDefaultStatus] = useState<TaskStatus>('To Do');
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadTasks = useCallback(async () => {
    try {
      const data = await tasksApi.list({
        search: search.trim() || undefined,
        priority: priorityFilter !== 'All' ? priorityFilter : undefined,
        sort: 'newest',
      });
      setTasks(data.tasks);
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [search, priorityFilter, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadTasks();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [loadTasks]);

  const moveTaskToStatus = async (taskId: number, targetStatus: TaskStatus) => {
    const current = tasks.find((t) => t.id === taskId);
    if (!current || current.status === targetStatus) return;

    const previous = tasks;
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: targetStatus } : t))
    );

    try {
      const { task: updated } = await tasksApi.update(taskId, { status: targetStatus });
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      if (selectedTask?.id === updated.id) {
        setSelectedTask(updated);
      }
      toast.success(`Moved "${updated.title}" to ${targetStatus}.`);
    } catch (err) {
      setTasks(previous);
      toast.error(extractApiError(err).message);
    }
  };

  const handleSaveTask = async (payload: TaskInput) => {
    if (editingTask) {
      await tasksApi.update(editingTask.id, payload);
      toast.success('Task updated.');
    } else {
      await tasksApi.create(payload);
      toast.success('Task created.');
    }
    setTaskModalOpen(false);
    setEditingTask(null);
    await loadTasks();
  };

  const handleDeleteConfirm = async () => {
    if (!deletingTask) return;
    setDeleteLoading(true);
    try {
      await tasksApi.remove(deletingTask.id);
      toast.success('Task deleted.');
      if (selectedTask?.id === deletingTask.id) {
        setSelectedTask(null);
      }
      setDeletingTask(null);
      await loadTasks();
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setDeleteLoading(false);
    }
  };

  const openNewInColumn = (status: TaskStatus) => {
    setEditingTask(null);
    setModalDefaultStatus(status);
    setTaskModalOpen(true);
  };

  return (
    <AppLayout title="Kanban Board" onQuickAdd={() => openNewInColumn('To Do')}>
      {/* Board Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 max-w-xl">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter board cards..."
              aria-label="Filter board cards"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <select
            aria-label="Filter board by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="All">All Priorities</option>
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p} Priority
              </option>
            ))}
          </select>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Drag cards between columns or use arrow controls to update status
        </p>
      </div>

      {/* 3-Column Kanban Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {COLUMNS.map(({ status, subtitle }) => {
          const columnTasks = tasks.filter((t) => t.status === status);
          const isDropTarget = dragOverColumn === status;
          const colIndex = TASK_STATUSES.indexOf(status);

          return (
            <section
              key={status}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverColumn !== status) setDragOverColumn(status);
              }}
              onDragLeave={() => {
                if (dragOverColumn === status) setDragOverColumn(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverColumn(null);
                const rawId = e.dataTransfer.getData('text/plain');
                const parsedId = Number(rawId) || draggedTaskId;
                setDraggedTaskId(null);
                if (parsedId) {
                  void moveTaskToStatus(parsedId, status);
                }
              }}
              className={`rounded-2xl border transition-colors min-h-[420px] flex flex-col ${
                isDropTarget
                  ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-[#0D1321]'
              }`}
            >
              {/* Column Header */}
              <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      {status}
                    </h2>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {columnTasks.length}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
                </div>

                <button
                  type="button"
                  onClick={() => openNewInColumn(status)}
                  aria-label={`Add task to ${status}`}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-white dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              {/* Cards */}
              <div className="p-3 space-y-3 flex-1">
                {loading && (
                  <div className="space-y-3">
                    <div className="h-24 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 animate-pulse" />
                    <div className="h-24 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 animate-pulse" />
                  </div>
                )}

                {!loading && columnTasks.length === 0 && (
                  <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700/80 px-4 py-10 text-center">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      No tasks in {status}.
                    </p>
                    <button
                      type="button"
                      onClick={() => openNewInColumn(status)}
                      className="mt-2 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      + Add a task here
                    </button>
                  </div>
                )}

                {!loading &&
                  columnTasks.map((task) => {
                    const dueInfo = formatRelativeDue(task.due_date, task.status);
                    const isDragging = draggedTaskId === task.id;
                    return (
                      <article
                        key={task.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggedTaskId(task.id);
                          e.dataTransfer.setData('text/plain', String(task.id));
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        onDragEnd={() => {
                          setDraggedTaskId(null);
                          setDragOverColumn(null);
                        }}
                        className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 transition-all cursor-grab active:cursor-grabbing ${
                          isDragging ? 'opacity-50 scale-[0.98]' : 'hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 min-w-0">
                            <GripVertical className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{task.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className={priorityTextClass(task.priority)}>
                              {task.priority}
                            </span>
                          </div>

                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTask(task);
                                setTaskModalOpen(true);
                              }}
                              aria-label={`Edit ${task.title}`}
                              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingTask(task)}
                              aria-label={`Delete ${task.title}`}
                              className="rounded-md p-1 text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedTask(task)}
                          className="mt-2 text-left block w-full"
                        >
                          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                            {task.title}
                          </h3>
                          {task.description && (
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                              {task.description}
                            </p>
                          )}
                        </button>

                        <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                          <span
                            className={`text-xs tabular-nums ${
                              dueInfo.tone === 'overdue'
                                ? 'text-rose-600 dark:text-rose-400 font-medium'
                                : dueInfo.tone === 'soon'
                                  ? 'text-amber-600 dark:text-amber-400 font-medium'
                                  : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {dueInfo.label}
                          </span>

                          <div className="flex items-center gap-1">
                            {colIndex > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  void moveTaskToStatus(task.id, TASK_STATUSES[colIndex - 1])
                                }
                                title={`Move to ${TASK_STATUSES[colIndex - 1]}`}
                                aria-label={`Move ${task.title} to ${TASK_STATUSES[colIndex - 1]}`}
                                className="rounded-md border border-slate-200 dark:border-slate-700 p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
                              >
                                <ChevronLeft className="h-3.5 w-3.5" />
                              </button>
                            )}
                            {colIndex < TASK_STATUSES.length - 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  void moveTaskToStatus(task.id, TASK_STATUSES[colIndex + 1])
                                }
                                title={`Move to ${TASK_STATUSES[colIndex + 1]}`}
                                aria-label={`Move ${task.title} to ${TASK_STATUSES[colIndex + 1]}`}
                                className="rounded-md border border-slate-200 dark:border-slate-700 p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
                              >
                                <ChevronRight className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
              </div>
            </section>
          );
        })}
      </div>

      <TaskModal
        open={taskModalOpen}
        task={editingTask}
        defaultPriority={user?.default_priority || 'Medium'}
        defaultStatus={modalDefaultStatus}
        onSubmit={handleSaveTask}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
      />

      <TaskDetailModal
        task={selectedTask}
        onClose={() => setSelectedTask(null)}
        onEdit={(task) => {
          setSelectedTask(null);
          setEditingTask(task);
          setTaskModalOpen(true);
        }}
        onDelete={(task) => setDeletingTask(task)}
        onStatusChange={(task, nextStatus) => void moveTaskToStatus(task.id, nextStatus)}
      />

      <ConfirmDialog
        open={Boolean(deletingTask)}
        title="Delete this task?"
        description={
          deletingTask
            ? `"${deletingTask.title}" will be permanently removed from your database.`
            : ''
        }
        loading={deleteLoading}
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setDeletingTask(null)}
      />
    </AppLayout>
  );
}
