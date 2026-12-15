import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  CheckSquare,
  Kanban,
  Lock,
  Moon,
  Search,
  Sun,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const HERO_IMAGE = '/src/assets/images/hero_taskflow_workspace_1797318030976.jpg';
const WORKFLOW_IMAGE = '/src/assets/images/workflow_studio_focus_1797318031520.jpg';

export function LandingPage() {
  const { user } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [workflowImgFailed, setWorkflowImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-slate-100">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-slate-50/90 dark:bg-[#090D16]/90 backdrop-blur-md">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            TaskFlow
          </Link>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-400"
          >
            <a
              href="#capabilities"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#workflow"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Workflow
            </a>
            <a
              href="#analytics"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Analytics
            </a>
            <a
              href="#security"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Security
            </a>
          </nav>

          <div className="shrink-0">
            <Link
              to={user ? '/dashboard' : '/register'}
              className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
            >
              {user ? 'Open Dashboard' : 'Get Started'}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
              Smart Task Management System
            </p>
            <h1
              className="mt-3 font-display font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08]"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)', textWrap: 'balance' }}
            >
              Organize daily work, track deadlines, and finish what matters.
            </h1>
            <p className="mt-5 text-base sm:text-lg leading-relaxed text-slate-600 dark:text-slate-400 max-w-xl">
              TaskFlow brings your task lists, drag-and-drop Kanban board, and live completion
              metrics together in one focused workspace backed by persistent per-user storage.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-5">
              <Link
                to={user ? '/dashboard' : '/register'}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors whitespace-nowrap"
              >
                <span>{user ? 'Go to Dashboard' : 'Create Free Account'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              {!user && (
                <Link
                  to="/login"
                  className="text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors whitespace-nowrap"
                >
                  Sign in to existing workspace →
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] sm:min-h-[360px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
              {!heroImgFailed ? (
                <img
                  src={HERO_IMAGE}
                  alt="Minimalist studio desk setup representing a calm, organized TaskFlow workspace"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-slate-100 to-indigo-50 dark:from-slate-900 dark:to-indigo-950/40">
                  <CheckSquare className="h-10 w-10 text-indigo-600 dark:text-indigo-400 mb-3" />
                  <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    Focused Workspace Architecture
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Capability Strip */}
        <div className="mt-14 pt-10 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Structured Task CRUD
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Create, update, prioritize, categorize, and delete tasks with instant SQLite writes.
            </p>
          </div>
          <div>
            <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Drag-and-Drop Kanban
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Move work seamlessly across To Do, In Progress, and Completed columns.
            </p>
          </div>
          <div>
            <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Live Productivity Stats
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Monitor completion rate, active workload, and overdue items from real database data.
            </p>
          </div>
          <div>
            <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Account Isolation
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Salted password hashing and authenticated sessions keep every workspace strictly private.
            </p>
          </div>
        </div>
      </section>

      {/* Capabilities Asymmetric Bento Grid */}
      <section
        id="capabilities"
        className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1422] py-16 lg:py-24"
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white"
              style={{ textWrap: 'balance' }}
            >
              Built for clear daily execution without visual clutter.
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
              Every view in TaskFlow stays synchronized with the same database records so your list,
              board, and metrics never drift out of sync.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    01. Interactive Productivity Dashboard
                  </h3>
                  <BarChart3 className="h-5 w-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400 max-w-xl">
                  See total tasks, completed counts, in-progress work, pending items, and overdue
                  alerts calculated directly from your saved tasks. Track weekly momentum and
                  upcoming deadlines in one glance.
                </p>
              </div>

              <div className="mt-8 grid grid-cols-3 gap-4 pt-6 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    Metric Engine
                  </span>
                  <span className="mt-1 block font-mono text-sm font-medium text-slate-900 dark:text-slate-100">
                    Real-time SQL
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    Status Stages
                  </span>
                  <span className="mt-1 block font-mono text-sm font-medium text-slate-900 dark:text-slate-100">
                    3 Workflows
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    Overdue Alerts
                  </span>
                  <span className="mt-1 block font-mono text-sm font-medium text-slate-900 dark:text-slate-100">
                    Automatic
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    02. Kanban Board
                  </h3>
                  <Kanban className="h-5 w-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Drag task cards between To Do, In Progress, and Completed columns, or use quick
                  keyboard-accessible status controls on mobile screens.
                </p>
              </div>
              <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                Instant status persistence on every drop
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    03. Fast Search & Filters
                  </h3>
                  <Search className="h-5 w-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Combine full-text search with priority, status, and category filters plus newest,
                  oldest, or due-date sorting to locate any deliverable in seconds.
                </p>
              </div>
              <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                Table and responsive card layouts included
              </div>
            </div>

            <div
              id="security"
              className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111827] p-7 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    04. Private Authenticated Workspace
                  </h3>
                  <Lock className="h-5 w-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400 max-w-xl">
                  Passwords are protected with per-user salted scrypt hashing, sessions are stored
                  as hashed tokens on the server, and every API query validates ownership so no user
                  can ever read or modify another account&apos;s tasks.
                </p>
              </div>
              <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                <span>Parameterized SQLite queries</span>
                <span aria-hidden="true">·</span>
                <span>Protected dashboard routes</span>
                <span aria-hidden="true">·</span>
                <span>JSON data export anytime</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow & Analytics Section */}
      <section id="workflow" className="py-16 lg:py-24">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-5">
              <div className="h-full min-h-[260px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
                {!workflowImgFailed ? (
                  <img
                    src={WORKFLOW_IMAGE}
                    alt="Clean studio workspace for planning projects and tracking schedules"
                    referrerPolicy="no-referrer"
                    onError={() => setWorkflowImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                    <CalendarClock className="h-10 w-10 text-indigo-600 dark:text-indigo-400 mb-3" />
                    <p className="font-display text-base font-semibold">Calm Planning Flow</p>
                  </div>
                )}
              </div>
            </div>

            <div id="analytics" className="lg:col-span-7 flex flex-col justify-center">
              <h2
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white"
                style={{ textWrap: 'balance' }}
              >
                From capture to completion in three straightforward steps.
              </h2>

              <div className="mt-8 divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
                <div className="py-5 flex gap-4">
                  <span className="font-mono text-sm font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                    01
                  </span>
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      Register and open your private workspace
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                      Sign up with your name, email, and password. Your profile preferences, light
                      or dark theme, and default task priority sync immediately.
                    </p>
                  </div>
                </div>

                <div className="py-5 flex gap-4">
                  <span className="font-mono text-sm font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                    02
                  </span>
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      Capture tasks with deadlines and categories
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                      Use the Quick Add modal or dedicated task editor to specify priority levels,
                      categories, descriptions, and due dates.
                    </p>
                  </div>
                </div>

                <div className="py-5 flex gap-4">
                  <span className="font-mono text-sm font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                    03
                  </span>
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      Execute on the board and review live progress
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                      Advance tasks across the Kanban board and watch your completion percentage,
                      weekly activity chart, and upcoming deadline queue update in real time.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <Link
                  to={user ? '/dashboard' : '/register'}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:hover:bg-indigo-700 transition-colors whitespace-nowrap"
                >
                  <span>{user ? 'Return to Workspace' : 'Start Organizing Tasks'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1422]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-slate-900 dark:text-white">TaskFlow</span>
            <span aria-hidden="true">·</span>
            <span>Smart Task Management System</span>
          </div>

          <div className="flex items-center gap-6">
            <Link to="/login" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Create Account
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              {resolvedTheme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
