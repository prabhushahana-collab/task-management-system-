import { Router } from 'express';
import type { Response } from 'express';
import { db } from '../db.ts';
import type { TaskRow } from '../db.ts';
import { requireAuth } from '../auth.ts';
import type { AuthenticatedRequest } from '../auth.ts';

export const tasksRouter = Router();

const VALID_PRIORITIES = new Set(['Low', 'Medium', 'High']);
const VALID_STATUSES = new Set(['To Do', 'In Progress', 'Completed']);
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parseTaskId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const num = Number(raw);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

function validateDueDate(value: unknown): { ok: boolean; normalized: string | null } {
  if (value === null || value === undefined || value === '') {
    return { ok: true, normalized: null };
  }
  if (typeof value !== 'string' || !DATE_REGEX.test(value.trim())) {
    return { ok: false, normalized: null };
  }
  const trimmed = value.trim();
  const parsed = new Date(`${trimmed}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return { ok: false, normalized: null };
  }
  return { ok: true, normalized: trimmed };
}

tasksRouter.use(requireAuth);

tasksRouter.get('/', (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
  const priority = typeof req.query.priority === 'string' ? req.query.priority.trim() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : 'newest';

  const clauses: string[] = ['user_id = ?'];
  const params: unknown[] = [userId];

  if (search) {
    clauses.push('(title LIKE ? OR description LIKE ? OR category LIKE ?)');
    const pattern = `%${search}%`;
    params.push(pattern, pattern, pattern);
  }

  if (status && status !== 'All' && VALID_STATUSES.has(status)) {
    clauses.push('status = ?');
    params.push(status);
  }

  if (priority && priority !== 'All' && VALID_PRIORITIES.has(priority)) {
    clauses.push('priority = ?');
    params.push(priority);
  }

  if (category && category !== 'All') {
    clauses.push('category = ?');
    params.push(category);
  }

  let orderBy = 'created_at DESC, id DESC';
  switch (sort) {
    case 'oldest':
      orderBy = 'created_at ASC, id ASC';
      break;
    case 'due_asc':
      orderBy = 'CASE WHEN due_date IS NULL THEN 1 ELSE 0 END ASC, due_date ASC, created_at DESC';
      break;
    case 'priority_desc':
      orderBy =
        "CASE priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END ASC, created_at DESC";
      break;
    case 'newest':
    default:
      orderBy = 'created_at DESC, id DESC';
      break;
  }

  const tasks = db
    .prepare(`SELECT * FROM tasks WHERE ${clauses.join(' AND ')} ORDER BY ${orderBy}`)
    .all(...params) as TaskRow[];

  const categoryRows = db
    .prepare(`SELECT DISTINCT category FROM tasks WHERE user_id = ? ORDER BY category ASC`)
    .all(userId) as { category: string }[];

  res.status(200).json({
    tasks,
    categories: categoryRows.map((row) => row.category),
  });
});

tasksRouter.post('/', (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';
  const priority = typeof req.body?.priority === 'string' ? req.body.priority.trim() : 'Medium';
  const status = typeof req.body?.status === 'string' ? req.body.status.trim() : 'To Do';
  const category =
    typeof req.body?.category === 'string' && req.body.category.trim().length > 0
      ? req.body.category.trim().slice(0, 40)
      : 'General';
  const dueCheck = validateDueDate(req.body?.due_date);

  const fieldErrors: Record<string, string> = {};
  if (!title || title.length > 160) {
    fieldErrors.title = 'Task title is required (max 160 characters).';
  }
  if (description.length > 2000) {
    fieldErrors.description = 'Description cannot exceed 2000 characters.';
  }
  if (!VALID_PRIORITIES.has(priority)) {
    fieldErrors.priority = 'Priority must be Low, Medium, or High.';
  }
  if (!VALID_STATUSES.has(status)) {
    fieldErrors.status = 'Status must be To Do, In Progress, or Completed.';
  }
  if (!dueCheck.ok) {
    fieldErrors.due_date = 'Due date must be a valid YYYY-MM-DD date.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    res.status(400).json({ error: 'Please check the task details.', fieldErrors });
    return;
  }

  const maxPosRow = db
    .prepare(`SELECT COALESCE(MAX(position), -1) AS maxPos FROM tasks WHERE user_id = ? AND status = ?`)
    .get(userId, status) as { maxPos: number };

  const now = new Date().toISOString();
  const result = db
    .prepare(
      `INSERT INTO tasks (user_id, title, description, priority, status, category, due_date, position, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      userId,
      title,
      description,
      priority,
      status,
      category,
      dueCheck.normalized,
      maxPosRow.maxPos + 1,
      now,
      now
    );

  const created = db
    .prepare(`SELECT * FROM tasks WHERE id = ? AND user_id = ?`)
    .get(Number(result.lastInsertRowid), userId) as TaskRow;

  res.status(201).json({ task: created, message: 'Task created successfully.' });
});

tasksRouter.get('/:id', (req: AuthenticatedRequest, res: Response) => {
  const id = parseTaskId(String(req.params.id));
  if (!id) {
    res.status(400).json({ error: 'Invalid task ID.' });
    return;
  }

  const task = db
    .prepare(`SELECT * FROM tasks WHERE id = ? AND user_id = ?`)
    .get(id, req.user!.id) as TaskRow | undefined;

  if (!task) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }

  res.status(200).json({ task });
});

tasksRouter.put('/:id', (req: AuthenticatedRequest, res: Response) => {
  const id = parseTaskId(String(req.params.id));
  if (!id) {
    res.status(400).json({ error: 'Invalid task ID.' });
    return;
  }

  const userId = req.user!.id;
  const existing = db
    .prepare(`SELECT * FROM tasks WHERE id = ? AND user_id = ?`)
    .get(id, userId) as TaskRow | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }

  const title =
    req.body?.title !== undefined
      ? typeof req.body.title === 'string'
        ? req.body.title.trim()
        : ''
      : existing.title;
  const description =
    req.body?.description !== undefined
      ? typeof req.body.description === 'string'
        ? req.body.description.trim()
        : ''
      : existing.description;
  const priority =
    req.body?.priority !== undefined
      ? typeof req.body.priority === 'string'
        ? req.body.priority.trim()
        : ''
      : existing.priority;
  const status =
    req.body?.status !== undefined
      ? typeof req.body.status === 'string'
        ? req.body.status.trim()
        : ''
      : existing.status;
  const category =
    req.body?.category !== undefined
      ? typeof req.body.category === 'string' && req.body.category.trim().length > 0
        ? req.body.category.trim().slice(0, 40)
        : 'General'
      : existing.category;
  const dueCheck =
    req.body?.due_date !== undefined
      ? validateDueDate(req.body.due_date)
      : { ok: true, normalized: existing.due_date };
  const position =
    typeof req.body?.position === 'number' && Number.isFinite(req.body.position)
      ? Math.max(0, Math.floor(req.body.position))
      : existing.position;

  const fieldErrors: Record<string, string> = {};
  if (!title || title.length > 160) {
    fieldErrors.title = 'Task title is required (max 160 characters).';
  }
  if (description.length > 2000) {
    fieldErrors.description = 'Description cannot exceed 2000 characters.';
  }
  if (!VALID_PRIORITIES.has(priority)) {
    fieldErrors.priority = 'Priority must be Low, Medium, or High.';
  }
  if (!VALID_STATUSES.has(status)) {
    fieldErrors.status = 'Status must be To Do, In Progress, or Completed.';
  }
  if (!dueCheck.ok) {
    fieldErrors.due_date = 'Due date must be a valid YYYY-MM-DD date.';
  }

  if (Object.keys(fieldErrors).length > 0) {
    res.status(400).json({ error: 'Please check the task details.', fieldErrors });
    return;
  }

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE tasks
     SET title = ?, description = ?, priority = ?, status = ?, category = ?, due_date = ?, position = ?, updated_at = ?
     WHERE id = ? AND user_id = ?`
  ).run(
    title,
    description,
    priority,
    status,
    category,
    dueCheck.normalized,
    position,
    now,
    id,
    userId
  );

  const updated = db
    .prepare(`SELECT * FROM tasks WHERE id = ? AND user_id = ?`)
    .get(id, userId) as TaskRow;

  res.status(200).json({ task: updated, message: 'Task updated successfully.' });
});

tasksRouter.delete('/:id', (req: AuthenticatedRequest, res: Response) => {
  const id = parseTaskId(String(req.params.id));
  if (!id) {
    res.status(400).json({ error: 'Invalid task ID.' });
    return;
  }

  const result = db
    .prepare(`DELETE FROM tasks WHERE id = ? AND user_id = ?`)
    .run(id, req.user!.id);

  if (result.changes === 0) {
    res.status(404).json({ error: 'Task not found.' });
    return;
  }

  res.status(200).json({ message: 'Task deleted successfully.' });
});
