import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

export interface UserRow {
  id: number;
  username: string;
  email: string;
  password_hash: string;
  bio: string;
  role: string;
  timezone: string;
  theme_preference: 'light' | 'dark' | 'system';
  default_priority: 'Low' | 'Medium' | 'High';
  created_at: string;
  updated_at: string;
}

export interface PublicUser {
  id: number;
  username: string;
  email: string;
  bio: string;
  role: string;
  timezone: string;
  theme_preference: 'light' | 'dark' | 'system';
  default_priority: 'Low' | 'Medium' | 'High';
  created_at: string;
  updated_at: string;
}

export interface TaskRow {
  id: number;
  user_id: number;
  title: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High';
  status: 'To Do' | 'In Progress' | 'Completed';
  category: string;
  due_date: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

const rawDbPath = process.env.DATABASE_PATH || path.join(process.cwd(), 'data', 'taskflow.db');
const resolvedDbPath = path.resolve(rawDbPath);
const dbDir = path.dirname(resolvedDbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new Database(resolvedDbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    bio TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'Product Builder',
    timezone TEXT NOT NULL DEFAULT 'UTC',
    theme_preference TEXT NOT NULL DEFAULT 'system' CHECK(theme_preference IN ('light', 'dark', 'system')),
    default_priority TEXT NOT NULL DEFAULT 'Medium' CHECK(default_priority IN ('Low', 'Medium', 'High')),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    priority TEXT NOT NULL DEFAULT 'Medium' CHECK(priority IN ('Low', 'Medium', 'High')),
    status TEXT NOT NULL DEFAULT 'To Do' CHECK(status IN ('To Do', 'In Progress', 'Completed')),
    category TEXT NOT NULL DEFAULT 'General',
    due_date TEXT,
    position INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_tasks_user_id ON tasks(user_id);
  CREATE INDEX IF NOT EXISTS idx_tasks_user_status ON tasks(user_id, status);
  CREATE INDEX IF NOT EXISTS idx_tasks_user_due_date ON tasks(user_id, due_date);
  CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
  CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
`);

export function toPublicUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    bio: row.bio,
    role: row.role,
    timezone: row.timezone,
    theme_preference: row.theme_preference,
    default_priority: row.default_priority,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}
