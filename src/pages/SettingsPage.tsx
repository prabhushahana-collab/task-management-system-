import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, LogOut, Monitor, Moon, Sun } from 'lucide-react';
import { AppLayout } from '../components/AppLayout';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { authApi, extractApiError, tasksApi } from '../services/api';
import type { TaskPriority, ThemePreference } from '../types';
import { TASK_PRIORITIES } from '../utils/taskHelpers';

const THEME_OPTIONS: { value: ThemePreference; label: string; description: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { value: 'light', label: 'Light', description: 'Crisp soft white workspace', icon: Sun },
  { value: 'dark', label: 'Dark', description: 'Deep slate low-glare surface', icon: Moon },
  { value: 'system', label: 'System', description: 'Match operating system theme', icon: Monitor },
];

export function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const { preference, setPreference } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();

  const [defaultPriority, setDefaultPriority] = useState<TaskPriority>(
    user?.default_priority || 'Medium'
  );
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleThemeSelect = async (nextTheme: ThemePreference) => {
    setPreference(nextTheme);
    try {
      const res = await authApi.updateProfile({ theme_preference: nextTheme });
      setUser(res.user);
      toast.success(`Theme updated to ${nextTheme}.`);
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handlePrioritySave = async (nextPriority: TaskPriority) => {
    setDefaultPriority(nextPriority);
    setSaving(true);
    try {
      const res = await authApi.updateProfile({ default_priority: nextPriority });
      setUser(res.user);
      toast.success(`Default task priority set to ${nextPriority}.`);
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setSaving(false);
    }
  };

  const handleExportTasks = async () => {
    setExporting(true);
    try {
      const { tasks } = await tasksApi.list({ sort: 'newest' });
      const blob = new Blob(
        [
          JSON.stringify(
            {
              exportedAt: new Date().toISOString(),
              account: user?.email,
              totalTasks: tasks.length,
              tasks,
            },
            null,
            2
          ),
        ],
        { type: 'application/json' }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `taskflow-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${tasks.length} tasks as JSON.`);
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setExporting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out of TaskFlow.');
    navigate('/login');
  };

  return (
    <AppLayout title="Settings">
      <div className="max-w-3xl space-y-6">
        {/* Appearance */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
          <div className="pb-4 mb-5 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Appearance
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Choose your preferred color mode. Saved automatically to your account.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {THEME_OPTIONS.map(({ value, label, description, icon: Icon }) => {
              const active = preference === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => void handleThemeSelect(value)}
                  className={`rounded-xl border p-4 text-left transition-colors ${
                    active
                      ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-500/10'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 ${
                      active
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  />
                  <p className="mt-3 font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {label}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{description}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Task Defaults */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
          <div className="pb-4 mb-5 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Workflow Preferences
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Set the default priority automatically selected when you create new tasks.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Default task priority
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Applies to Quick Add modals and the full task editor.
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
              {TASK_PRIORITIES.map((priority) => (
                <button
                  key={priority}
                  type="button"
                  disabled={saving}
                  onClick={() => void handlePrioritySave(priority)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    defaultPriority === priority
                      ? 'bg-white dark:bg-[#111827] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {priority}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Data & Session */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5">
          <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Data & Session
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Download a portable JSON copy of your tasks or end your current session.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Export workspace tasks
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Includes titles, descriptions, categories, statuses, priorities, and due dates.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleExportTasks()}
              disabled={exporting}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>{exporting ? 'Exporting...' : 'Download JSON'}</span>
            </button>
          </div>

          <div className="pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Sign out of this device
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Revokes your active session token on the server immediately.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 dark:border-rose-900/60 px-4 py-2 text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors whitespace-nowrap"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </section>
      </div>
    </AppLayout>
  );
}
