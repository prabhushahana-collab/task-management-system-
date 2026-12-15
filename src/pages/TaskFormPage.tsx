import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { TaskForm } from '../components/TaskModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractApiError, tasksApi } from '../services/api';
import type { Task, TaskInput } from '../types';

export function TaskFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(isEdit);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    (async () => {
      try {
        const fetched = await tasksApi.getById(id);
        if (active) setTask(fetched);
      } catch (err) {
        if (active) setError(extractApiError(err).message);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmit = async (payload: TaskInput) => {
    if (isEdit && task) {
      await tasksApi.update(task.id, payload);
      toast.success('Task updated.');
    } else {
      await tasksApi.create(payload);
      toast.success('Task created.');
    }
    navigate('/tasks');
  };

  return (
    <AppLayout title={isEdit ? 'Edit Task' : 'New Task'}>
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <Link
            to="/tasks"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to All Tasks</span>
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 sm:p-8">
          <div className="pb-5 mb-6 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {isEdit ? 'Edit Task Details' : 'Create a New Task'}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {isEdit
                ? 'Modify title, description, priority, status, or due date.'
                : 'Define clear deliverables, priority level, category, and deadline.'}
            </p>
          </div>

          {loading && (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              Loading task details...
            </div>
          )}

          {!loading && error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
            >
              {error}
            </div>
          )}

          {!loading && !error && (
            <TaskForm
              initialTask={task}
              defaultPriority={user?.default_priority || 'Medium'}
              onSubmit={handleSubmit}
              onCancel={() => navigate('/tasks')}
            />
          )}
        </div>
      </div>
    </AppLayout>
  );
}
