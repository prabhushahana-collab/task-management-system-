# TaskFlow – Smart Task Management System

TaskFlow is a full-stack task management web application with secure user authentication, a live SQLite-backed productivity dashboard, full CRUD task management, search and filtering, and a drag-and-drop Kanban board.

## Architecture Overview

- **Frontend**: React 19, TypeScript, React Router, Axios, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js + Express REST API (`server.ts`)
- **Database**: SQLite (`better-sqlite3`, WAL mode, enforced foreign keys)
- **Authentication**: Salted `scrypt` password hashing, server-stored SHA-256 session tokens (`sessions` table), `HttpOnly; Secure; SameSite=None; Partitioned` cookies paired with in-memory Bearer headers, and strict per-user ownership checks on every task query.

## Project Structure

```text
.
├── server.ts                  # Express server + Vite dev middleware / static prod server
├── server/
│   ├── db.ts                  # SQLite initialization, schema, constraints, and indexes
│   ├── auth.ts                # Password hashing, session helpers, requireAuth middleware
│   └── routes/
│       ├── auth.ts            # /api/register, /api/login, /api/logout, /api/me
│       ├── tasks.ts           # /api/tasks CRUD + search/filter/sort
│       └── dashboard.ts       # /api/dashboard/stats real-time SQL aggregations
├── src/
│   ├── components/            # AppLayout, ProtectedRoute, TaskModal, TaskDetailModal, ConfirmDialog
│   ├── context/               # AuthContext, ThemeContext, ToastContext
│   ├── pages/                 # Landing, Login, Register, Dashboard, Tasks, Kanban, TaskForm, Profile, Settings
│   ├── services/              # Axios API client (src/services/api.ts)
│   ├── types/                 # Shared TypeScript interfaces
│   ├── utils/                 # Date formatting, overdue detection, style helpers
│   ├── App.tsx                # React Router configuration
│   └── main.tsx               # Application bootstrap
├── .env.example               # Environment variable reference
└── package.json
```

## Database Schema (SQLite)

- **`users`**: `id`, `username`, `email` (unique, case-insensitive), `password_hash`, `bio`, `role`, `timezone`, `theme_preference`, `default_priority`, `created_at`, `updated_at`
- **`sessions`**: `token_hash` (primary key), `user_id` (FK → `users.id` ON DELETE CASCADE), `expires_at`, `created_at`
- **`tasks`**: `id`, `user_id` (FK → `users.id` ON DELETE CASCADE), `title`, `description`, `priority` (`Low`|`Medium`|`High`), `status` (`To Do`|`In Progress`|`Completed`), `category`, `due_date`, `position`, `created_at`, `updated_at`

## REST API Reference

### Authentication
- `POST /api/register` — Register a new user account
- `POST /api/login` — Authenticate and open a session
- `POST /api/logout` — Revoke current session
- `GET /api/me` — Fetch authenticated user profile
- `PUT /api/me` — Update profile and preferences
- `PUT /api/me/password` — Verify current password, update hash, and rotate sessions

### Tasks (Authenticated, User-Scoped)
- `GET /api/tasks` — List tasks with `search`, `status`, `priority`, `category`, and `sort` (`newest`, `oldest`, `due_asc`, `priority_desc`)
- `POST /api/tasks` — Create a new task
- `GET /api/tasks/:id` — Fetch a single task owned by the signed-in user
- `PUT /api/tasks/:id` — Update task fields or workflow status
- `DELETE /api/tasks/:id` — Permanently delete a task

### Dashboard
- `GET /api/dashboard/stats` — Real-time SQLite counts (`totalTasks`, `completedTasks`, `pendingTasks`, `inProgressTasks`, `overdueTasks`), completion percentage, priority/category breakdowns, 7-day activity, recent tasks, and upcoming deadlines

## Local Installation & Development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (optional)
cp .env.example .env

# 3. Start full-stack dev server on http://localhost:3000
npm run dev
```

## Production Build & Deployment (Render / Cloud Run / VPS)

```bash
# Build frontend bundle
npm run build

# Start production server
NODE_ENV=production PORT=3000 npm start
```

### Render Deployment Guide
1. Push this repository to GitHub.
2. Create a new **Web Service** in Render connected to your GitHub repo.
3. Configure:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `NODE_ENV=production npm start`
   - **Environment Variables**: `PORT=3000`, `DATABASE_PATH=/var/data/taskflow.db` (attach a Render Persistent Disk mounted at `/var/data` so your SQLite database persists across deploys).

## Testing Checklist

1. Register a new account and verify duplicate email registration returns `409 Conflict`.
2. Log out and confirm protected routes (`/dashboard`, `/tasks`, `/board`) redirect to `/login`.
3. Log in with invalid credentials and confirm a `401` error alert appears.
4. Create tasks with varied priorities, categories, and due dates (including a past date to test Overdue tracking).
5. Drag cards across `To Do`, `In Progress`, and `Completed` on `/board` and confirm `/dashboard` stats update immediately.
6. Search, filter, edit, and delete a task (confirming the confirmation modal appears before deletion).
7. Register a second account and verify complete isolation between users.
