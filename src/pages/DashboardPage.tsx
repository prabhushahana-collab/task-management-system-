import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckSquare,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { TaskModal } from '../components/TaskModal';
import { TaskDetailModal } from '../components/TaskDetailModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { dashboardApi, extractApiError, tasksApi } from '../services/api';
import type { DashboardStats, Task, TaskInput, TaskStatus } from '../types';
import {
  formatRelativeDue,
  priorityTextClass,
  statusTextClass,
} from '../utils/taskHelpers';

export function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadStats = useCallback(async () => {
    setError(null);
    try {
      const data = await dashboardApi.getStats();
      setStats(data);
    } catch (err) {
      setError(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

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
    await loadStats();
  };

  const handleStatusChange = async (task: Task, nextStatus: TaskStatus) => {
    try {
      const { task: updated } = await tasksApi.update(task.id, { status: nextStatus });
      if (selectedTask?.id === task.id) {
        setSelectedTask(updated);
      }
      toast.success(`Moved to ${nextStatus}.`);
      await loadStats();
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
      await loadStats();
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setDeleteLoading(false);
    }
  };

  const openCreateModal = () => {
    setEditingTask(null);
    setTaskModalOpen(true);
  };

  const maxWeeklyVal = stats
    ? Math.max(1, ...stats.weeklyActivity.map((d) => Math.max(d.created, d.completed)))
    : 1;

  return (
    <AppLayout title="Dashboard" onQuickAdd={openCreateModal}>
      {/* Greeting & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome back, {user?.username.split(' ')[0]}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Live task metrics, completion progress, and upcoming deadlines from your workspace.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/board"
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            Open Board
          </Link>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Quick Add Task</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-5 flex items-center justify-between gap-4">
          <p className="text-sm text-rose-700 dark:text-rose-300">{error}</p>
          <button
            type="button"
            onClick={() => void loadStats()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 dark:border-rose-800 px-3 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/40"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="mt-6 space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className="h-28 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 animate-pulse"
              />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 h-64 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] animate-pulse" />
            <div className="lg:col-span-5 h-64 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] animate-pulse" />
          </div>
        </div>
      )}

      {!loading && stats && (
        <div className="mt-6 space-y-6">
          {/* 5 KPI Statistics Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Tasks</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
                {stats.totalTasks}
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {stats.completionRate}% completed overall
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Completed</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {stats.completedTasks}
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Finished deliverables
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Pending</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
                {stats.pendingTasks}
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Waiting in To Do</p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">In Progress</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                {stats.inProgressTasks}
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Active execution</p>
            </div>

            <div className="col-span-2 md:col-span-1 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Overdue</p>
              <p
                className={`mt-2 font-mono text-3xl font-semibold tabular-nums ${
                  stats.overdueTasks > 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {stats.overdueTasks}
              </p>
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                {stats.overdueTasks > 0 ? 'Requires attention' : 'All deadlines on track'}
              </p>
            </div>
          </div>

          {/* Empty state CTA if user has zero tasks */}
          {stats.totalTasks === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] px-6 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                <CheckSquare className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                Your workspace is ready for your first task
              </h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                Add a task with a priority, category, and due date. Your completion metrics, weekly
                activity chart, and deadline tracker will update automatically.
              </p>
              <div className="mt-6 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  Create First Task
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Productivity Progress + Weekly Activity */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                        Productivity Progress
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Completion velocity and 7-day task activity
                      </p>
                    </div>
                    <span className="font-mono text-2xl font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                      {stats.completionRate}%
                    </span>
                  </div>

                  {/* Completion Progress Bar */}
                  <div className="mt-4">
                    <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-300"
                        style={{ width: `${stats.completionRate}%` }}
                      />
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>
                        {stats.completedTasks} of {stats.totalTasks} tasks completed
                      </span>
                      <span>
                        High: {stats.byPriority.High} · Medium: {stats.byPriority.Medium} · Low:{' '}
                        {stats.byPriority.Low}
                      </span>
                    </div>
                  </div>

                  {/* 7-Day Activity Bar Chart */}
                  <div className="mt-7 pt-6 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-4">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        Last 7 days activity
                      </span>
                      <div className="flex items-center gap-4">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-xs bg-slate-300 dark:bg-slate-600" />
                          Created
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-xs bg-indigo-600 dark:bg-indigo-500" />
                          Completed
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-36">
                      {stats.weeklyActivity.map((day) => {
                        const createdPct = Math.round((day.created / maxWeeklyVal) * 100);
                        const completedPct = Math.round((day.completed / maxWeeklyVal) * 100);
                        return (
                          <div
                            key={day.date}
                            className="flex flex-col items-center gap-2 h-full justify-end"
                            title={`${day.date}: ${day.created} created, ${day.completed} completed`}
                          >
                            <div className="w-full flex items-end justify-center gap-1 flex-1">
                              <div
                                className="w-2.5 sm:w-3 rounded-t-sm bg-slate-300 dark:bg-slate-700 transition-all"
                                style={{ height: `${Math.max(day.created > 0 ? 12 : 4, createdPct)}%` }}
                              />
                              <div
                                className="w-2.5 sm:w-3 rounded-t-sm bg-indigo-600 dark:bg-indigo-500 transition-all"
                                style={{
                                  height: `${Math.max(day.completed > 0 ? 12 : 4, completedPct)}%`,
                                }}
                              />
                            </div>
                            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                              {day.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>

                {/* Category Breakdown */}
                <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col justify-between">
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      Progress by Category
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Distribution across your active workstreams
                    </p>

                    <div className="mt-5 space-y-4">
                      {stats.byCategory.map((cat) => {
                        const pct = cat.total > 0 ? Math.round((cat.completed / cat.total) * 100) : 0;
                        return (
                          <div key={cat.category}>
                            <div className="flex items-center justify-between text-sm mb-1.5">
                              <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                                {cat.category}
                              </span>
                              <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                                {cat.completed}/{cat.total} ({pct}%)
                              </span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-blue-600 dark:bg-blue-500 transition-all duration-300"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Showing top {stats.byCategory.length} categories</span>
                    <Link
                      to="/tasks"
                      className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      Filter all tasks →
                    </Link>
                  </div>
                </section>
              </div>

              {/* Recent Tasks & Upcoming Deadlines */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      Recent Tasks
                    </h3>
                    <Link
                      to="/tasks"
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap"
                    >
                      <span>View all</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {stats.recentTasks.map((task) => {
                      const isDone = task.status === 'Completed';
                      return (
                        <div
                          key={task.id}
                          className="px-6 py-3.5 flex items-start gap-3.5 hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              void handleStatusChange(task, isDone ? 'To Do' : 'Completed')
                            }
                            aria-label={isDone ? 'Mark as To Do' : 'Mark as Completed'}
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                              isDone
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'border-slate-300 dark:border-slate-600 hover:border-indigo-500'
                            }`}
                          >
                            {isDone && <Check className="h-3.5 w-3.5" />}
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedTask(task)}
                            className="flex-1 min-w-0 text-left"
                          >
                            <p
                              className={`text-sm font-medium truncate ${
                                isDone
                                  ? 'line-through text-slate-400 dark:text-slate-500'
                                  : 'text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              {task.title}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                              <span>{task.category}</span>
                              <span aria-hidden="true">·</span>
                              <span className={priorityTextClass(task.priority)}>
                                {task.priority}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className={statusTextClass(task.status)}>{task.status}</span>
                            </div>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      Upcoming Deadlines
                    </h3>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {stats.upcomingDeadlines.length} scheduled
                    </span>
                  </div>

                  {stats.upcomingDeadlines.length === 0 ? (
                    <div className="px-6 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                      No upcoming deadlines on active tasks.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {stats.upcomingDeadlines.map((task) => {
                        const dueInfo = formatRelativeDue(task.due_date, task.status);
                        return (
                          <button
                            key={task.id}
                            type="button"
                            onClick={() => setSelectedTask(task)}
                            className="w-full px-6 py-3.5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors flex items-start justify-between gap-4"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                                {task.title}
                              </p>
                              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                {task.category} ·{' '}
                                <span className={priorityTextClass(task.priority)}>
                                  {task.priority}
                                </span>
                              </p>
                            </div>
                            <div className="shrink-0 flex items-center gap-1.5 text-xs tabular-nums">
                              <Calendar className="h-3.5 w-3.5 text-slate-400" />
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
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>
            </>
          )}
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
