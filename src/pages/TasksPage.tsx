import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Edit3,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { TaskModal } from '../components/TaskModal';
import { TaskDetailModal } from '../components/TaskDetailModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError, tasksApi } from '../services/api';
import type { Task, TaskInput, TaskQueryParams, TaskStatus } from '../types';
import {
  formatRelativeDue,
  priorityTextClass,
  statusTextClass,
  TASK_PRIORITIES,
} from '../utils/taskHelpers';

const STATUS_TABS = ['All', 'To Do', 'In Progress', 'Completed'] as const;

export function TasksPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<TaskQueryParams['sort']>('newest');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchTasks = useCallback(async () => {
    setError(null);
    try {
      const data = await tasksApi.list({
        search: search.trim() || undefined,
        status: statusFilter !== 'All' ? statusFilter : undefined,
        priority: priorityFilter !== 'All' ? priorityFilter : undefined,
        category: categoryFilter !== 'All' ? categoryFilter : undefined,
        sort: sortBy,
      });
      setTasks(data.tasks);
      setCategories(data.categories);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter, categoryFilter, sortBy]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchTasks();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [fetchTasks]);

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
    await fetchTasks();
  };

  const handleStatusChange = async (task: Task, nextStatus: TaskStatus) => {
    try {
      const { task: updated } = await tasksApi.update(task.id, { status: nextStatus });
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      if (selectedTask?.id === updated.id) {
        setSelectedTask(updated);
      }
      toast.success(`Task marked as ${nextStatus}.`);
      if (statusFilter !== 'All' && statusFilter !== nextStatus) {
        await fetchTasks();
      }
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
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
      await fetchTasks();
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setDeleteLoading(false);
    }
  };

  const hasActiveFilters =
    search.trim().length > 0 ||
    statusFilter !== 'All' ||
    priorityFilter !== 'All' ||
    categoryFilter !== 'All';

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setPriorityFilter('All');
    setCategoryFilter('All');
    setSortBy('newest');
  };

  return (
    <AppLayout
      title="All Tasks"
      onQuickAdd={() => {
        setEditingTask(null);
        setTaskModalOpen(true);
      }}
    >
      {/* Top Toolbar */}
      <div className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Segmented Status Filter */}
          <div
            role="tablist"
            aria-label="Filter tasks by status"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 overflow-x-auto max-w-full"
          >
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab}
                onClick={() => setStatusFilter(tab)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === tab
                    ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/tasks/new"
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Full Editor
            </Link>
            <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="Table view"
                className={`rounded-md p-1.5 transition-colors ${
                  viewMode === 'table'
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <List className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                aria-label="Card grid view"
                className={`rounded-md p-1.5 transition-colors ${
                  viewMode === 'cards'
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Search + Dropdown Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="sm:col-span-2 lg:col-span-5 relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks by title, description, or category..."
              aria-label="Search tasks"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="All">All Priorities</option>
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p} Priority
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="All">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3 flex items-center gap-2">
            <select
              aria-label="Sort tasks"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as TaskQueryParams['sort'])}
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="newest">Sort: Newest first</option>
              <option value="oldest">Sort: Oldest first</option>
              <option value="due_asc">Sort: Soonest due date</option>
              <option value="priority_desc">Sort: Highest priority</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                title="Reset all filters"
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-3 py-2.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white whitespace-nowrap"
              >
                <X className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      {/* Results summary */}
      <div className="mt-6 mb-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
        <span>
          {loading ? 'Loading tasks...' : `${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'} shown`}
        </span>
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] divide-y divide-slate-100 dark:divide-slate-800">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="h-14 px-5 flex items-center gap-4 animate-pulse">
              <div className="h-4 w-4 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-24 rounded bg-slate-100 dark:bg-slate-800/70 ml-auto" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && tasks.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] px-6 py-14 text-center">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            {hasActiveFilters ? 'No tasks match your current filters' : 'No tasks created yet'}
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            {hasActiveFilters
              ? 'Try clearing your search query or switching status and priority filters.'
              : 'Create your first task to start organizing deadlines, categories, and workflow status.'}
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Clear Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setEditingTask(null);
                  setTaskModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Create Task
              </button>
            )}
          </div>
        </div>
      )}

      {/* Table View */}
      {!loading && tasks.length > 0 && viewMode === 'table' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 pl-5 pr-3 w-10">Done</th>
                  <th className="py-3 px-3">Task</th>
                  <th className="py-3 px-3 whitespace-nowrap">Category</th>
                  <th className="py-3 px-3 whitespace-nowrap">Priority</th>
                  <th className="py-3 px-3 whitespace-nowrap">Status</th>
                  <th className="py-3 px-3 whitespace-nowrap">Due Date</th>
                  <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {tasks.map((task) => {
                  const isDone = task.status === 'Completed';
                  const dueInfo = formatRelativeDue(task.due_date, task.status);
                  return (
                    <tr
                      key={task.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="py-3.5 pl-5 pr-3 align-middle">
                        <button
                          type="button"
                          onClick={() =>
                            void handleStatusChange(task, isDone ? 'To Do' : 'Completed')
                          }
                          aria-label={isDone ? 'Mark as To Do' : 'Mark as Completed'}
                          className={`flex h-5 w-5 items-center justify-center rounded-md border transition-colors ${
                            isDone
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-slate-300 dark:border-slate-600 hover:border-indigo-500'
                          }`}
                        >
                          {isDone && <Check className="h-3.5 w-3.5" />}
                        </button>
                      </td>

                      <td className="py-3.5 px-3 max-w-md">
                        <button
                          type="button"
                          onClick={() => setSelectedTask(task)}
                          className="text-left block w-full group"
                        >
                          <p
                            className={`font-medium truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors ${
                              isDone
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {task.title}
                          </p>
                          {task.description && (
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                              {task.description}
                            </p>
                          )}
                        </button>
                      </td>

                      <td className="py-3.5 px-3 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {task.category}
                      </td>

                      <td className="py-3.5 px-3 text-xs whitespace-nowrap">
                        <span className={priorityTextClass(task.priority)}>{task.priority}</span>
                      </td>

                      <td className="py-3.5 px-3 text-xs whitespace-nowrap">
                        <select
                          aria-label={`Change status for ${task.title}`}
                          value={task.status}
                          onChange={(e) =>
                            void handleStatusChange(task, e.target.value as TaskStatus)
                          }
                          className={`rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2 py-1 text-xs focus:border-indigo-500 focus:outline-none ${statusTextClass(task.status)}`}
                        >
                          <option value="To Do" className="bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100">
                            To Do
                          </option>
                          <option value="In Progress" className="bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100">
                            In Progress
                          </option>
                          <option value="Completed" className="bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100">
                            Completed
                          </option>
                        </select>
                      </td>

                      <td className="py-3.5 px-3 text-xs whitespace-nowrap tabular-nums">
                        <span
                          className={
                            dueInfo.tone === 'overdue'
                              ? 'text-rose-600 dark:text-rose-400 font-medium'
                              : dueInfo.tone === 'soon'
                                ? 'text-amber-600 dark:text-amber-400 font-medium'
                                : 'text-slate-600 dark:text-slate-400'
                          }
                        >
                          {dueInfo.label}
                        </span>
                      </td>

                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTask(task);
                              setTaskModalOpen(true);
                            }}
                            aria-label={`Edit ${task.title}`}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingTask(task)}
                            aria-label={`Delete ${task.title}`}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Responsive Card Grid View */}
      {!loading && tasks.length > 0 && viewMode === 'cards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {tasks.map((task) => {
            const isDone = task.status === 'Completed';
            const dueInfo = formatRelativeDue(task.due_date, task.status);
            return (
              <article
                key={task.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex flex-col justify-between gap-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="truncate">{task.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className={priorityTextClass(task.priority)}>{task.priority}</span>
                    </div>
                    <span className={statusTextClass(task.status)}>{task.status}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedTask(task)}
                    className="mt-2.5 text-left block w-full"
                  >
                    <h3
                      className={`font-display text-base font-semibold leading-snug ${
                        isDone
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {task.title}
                    </h3>
                    {task.description && (
                      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                        {task.description}
                      </p>
                    )}
                  </button>
                </div>

                <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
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
                    <button
                      type="button"
                      onClick={() =>
                        void handleStatusChange(task, isDone ? 'To Do' : 'Completed')
                      }
                      className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      {isDone ? 'Reopen' : 'Complete'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTask(task);
                        setTaskModalOpen(true);
                      }}
                      aria-label={`Edit ${task.title}`}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-indigo-600 dark:hover:text-indigo-400"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingTask(task)}
                      aria-label={`Delete ${task.title}`}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <TaskModal
        open={taskModalOpen}
        task={editingTask}
        defaultPriority={user?.default_priority || 'Medium'}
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
        onStatusChange={(task, nextStatus) => void handleStatusChange(task, nextStatus)}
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
