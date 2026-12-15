import { Router } from 'express';
import type { Response } from 'express';
import { db, toPublicUser } from '../db.ts';
import type { UserRow } from '../db.ts';
import {
  clearSessionCookie,
  createSession,
  deleteAllUserSessions,
  deleteSessionByHash,
  hashPassword,
  requireAuth,
  setSessionCookie,
  verifyPassword,
} from '../auth.ts';
import type { AuthenticatedRequest } from '../auth.ts';

export const authRouter = Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_THEMES = new Set(['light', 'dark', 'system']);
const VALID_PRIORITIES = new Set(['Low', 'Medium', 'High']);

authRouter.post('/register', (req, res: Response) => {
  const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  const errors: Record<string, string> = {};
  if (username.length < 2 || username.length > 50) {
    errors.username = 'Name must be between 2 and 50 characters.';
  }
  if (!EMAIL_REGEX.test(email) || email.length > 120) {
    errors.email = 'Please enter a valid email address.';
  }
  if (password.length < 8 || password.length > 128) {
    errors.password = 'Password must be at least 8 characters long.';
  }

  if (Object.keys(errors).length > 0) {
    res.status(400).json({ error: 'Please fix the highlighted fields.', fieldErrors: errors });
    return;
  }

  const existing = db.prepare(`SELECT id FROM users WHERE email = ?`).get(email);
  if (existing) {
    res.status(409).json({
      error: 'An account with this email already exists.',
      fieldErrors: { email: 'This email is already registered.' },
    });
    return;
  }

  const passwordHash = hashPassword(password);
  const now = new Date().toISOString();

  try {
    const result = db
      .prepare(
        `INSERT INTO users (username, email, password_hash, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?)`
      )
      .run(username, email, passwordHash, now, now);

    const userId = Number(result.lastInsertRowid);
    const createdUser = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userId) as UserRow;

    const { token } = createSession(userId);
    setSessionCookie(req, res, token);

    res.status(201).json({
      user: toPublicUser(createdUser),
      token,
      message: 'Account created successfully.',
    });
  } catch (err: unknown) {
    const code = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code) : '';
    if (code === 'SQLITE_CONSTRAINT_UNIQUE') {
      res.status(409).json({
        error: 'An account with this email already exists.',
        fieldErrors: { email: 'This email is already registered.' },
      });
      return;
    }
    res.status(500).json({ error: 'Unable to create account right now. Please try again.' });
  }
});

authRouter.post('/login', (req, res: Response) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const user = db.prepare(`SELECT * FROM users WHERE email = ?`).get(email) as UserRow | undefined;
  if (!user || !verifyPassword(password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const { token } = createSession(user.id);
  setSessionCookie(req, res, token);

  res.status(200).json({
    user: toPublicUser(user),
    token,
    message: 'Signed in successfully.',
  });
});

authRouter.post('/logout', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  if (req.sessionTokenHash) {
    deleteSessionByHash(req.sessionTokenHash);
  }
  clearSessionCookie(req, res);
  res.status(200).json({ message: 'Signed out successfully.' });
});

authRouter.get('/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.status(200).json({ user: req.user });
});

authRouter.put('/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const current = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userId) as UserRow | undefined;
  if (!current) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }

  const username =
    typeof req.body?.username === 'string' ? req.body.username.trim() : current.username;
  const bio = typeof req.body?.bio === 'string' ? req.body.bio.trim().slice(0, 280) : current.bio;
  const role = typeof req.body?.role === 'string' ? req.body.role.trim().slice(0, 60) : current.role;
  const timezone =
    typeof req.body?.timezone === 'string' ? req.body.timezone.trim().slice(0, 60) : current.timezone;
  const themePreference =
    typeof req.body?.theme_preference === 'string'
      ? req.body.theme_preference
      : current.theme_preference;
  const defaultPriority =
    typeof req.body?.default_priority === 'string'
      ? req.body.default_priority
      : current.default_priority;

  if (username.length < 2 || username.length > 50) {
    res.status(400).json({ error: 'Name must be between 2 and 50 characters.' });
    return;
  }
  if (!VALID_THEMES.has(themePreference)) {
    res.status(400).json({ error: 'Invalid theme preference.' });
    return;
  }
  if (!VALID_PRIORITIES.has(defaultPriority)) {
    res.status(400).json({ error: 'Invalid default priority.' });
    return;
  }

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE users
     SET username = ?, bio = ?, role = ?, timezone = ?, theme_preference = ?, default_priority = ?, updated_at = ?
     WHERE id = ?`
  ).run(username, bio, role, timezone, themePreference, defaultPriority, now, userId);

  const updated = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userId) as UserRow;
  res.status(200).json({ user: toPublicUser(updated), message: 'Profile updated.' });
});

authRouter.put('/me/password', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

  if (!currentPassword || !newPassword) {
    res.status(400).json({ error: 'Current password and new password are required.' });
    return;
  }
  if (newPassword.length < 8 || newPassword.length > 128) {
    res.status(400).json({ error: 'New password must be at least 8 characters long.' });
    return;
  }

  const user = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userId) as UserRow | undefined;
  if (!user || !verifyPassword(currentPassword, user.password_hash)) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }

  const newHash = hashPassword(newPassword);
  const now = new Date().toISOString();
  db.prepare(`UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`).run(
    newHash,
    now,
    userId
  );

  // Rotate sessions for security
  deleteAllUserSessions(userId);
  const { token } = createSession(userId);
  setSessionCookie(req, res, token);

  res.status(200).json({ token, message: 'Password updated successfully.' });
});
