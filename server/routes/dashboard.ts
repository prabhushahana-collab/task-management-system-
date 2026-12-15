import { Router } from 'express';
import type { Response } from 'express';
import { db } from '../db.ts';
import type { TaskRow } from '../db.ts';
import { requireAuth } from '../auth.ts';
import type { AuthenticatedRequest } from '../auth.ts';

export const dashboardRouter = Router();

dashboardRouter.use(requireAuth);

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

dashboardRouter.get('/stats', (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const today = getTodayIsoDate();

  const counts = db
    .prepare(
      `SELECT
         COUNT(*) AS totalTasks,
         SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completedTasks,
         SUM(CASE WHEN status = 'To Do' THEN 1 ELSE 0 END) AS pendingTasks,
         SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) AS inProgressTasks,
         SUM(CASE WHEN status != 'Completed' AND due_date IS NOT NULL AND due_date < ? THEN 1 ELSE 0 END) AS overdueTasks
       FROM tasks
       WHERE user_id = ?`
    )
    .get(today, userId) as {
    totalTasks: number;
    completedTasks: number | null;
    pendingTasks: number | null;
    inProgressTasks: number | null;
    overdueTasks: number | null;
  };

  const totalTasks = counts.totalTasks || 0;
  const completedTasks = counts.completedTasks || 0;
  const pendingTasks = counts.pendingTasks || 0;
  const inProgressTasks = counts.inProgressTasks || 0;
  const overdueTasks = counts.overdueTasks || 0;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const priorityRows = db
    .prepare(
      `SELECT priority, COUNT(*) AS count
       FROM tasks
       WHERE user_id = ?
       GROUP BY priority`
    )
    .all(userId) as { priority: string; count: number }[];

  const byPriority: Record<'High' | 'Medium' | 'Low', number> = {
    High: 0,
    Medium: 0,
    Low: 0,
  };
  for (const row of priorityRows) {
    if (row.priority === 'High' || row.priority === 'Medium' || row.priority === 'Low') {
      byPriority[row.priority] = row.count;
    }
  }

  const byCategory = db
    .prepare(
      `SELECT
         category,
         COUNT(*) AS total,
         SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed
       FROM tasks
       WHERE user_id = ?
       GROUP BY category
       ORDER BY total DESC, category ASC
       LIMIT 6`
    )
    .all(userId) as { category: string; total: number; completed: number }[];

  const recentTasks = db
    .prepare(
      `SELECT *
       FROM tasks
       WHERE user_id = ?
       ORDER BY updated_at DESC, id DESC
       LIMIT 5`
    )
    .all(userId) as TaskRow[];

  const upcomingDeadlines = db
    .prepare(
      `SELECT *
       FROM tasks
       WHERE user_id = ? AND status != 'Completed' AND due_date IS NOT NULL
       ORDER BY due_date ASC, CASE priority WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END ASC
       LIMIT 6`
    )
    .all(userId) as TaskRow[];

  // Compute last 7 days real activity from created_at & updated_at
  const weeklyActivity: { date: string; label: string; created: number; completed: number }[] = [];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const allUserTasks = db
    .prepare(`SELECT status, created_at, updated_at FROM tasks WHERE user_id = ?`)
    .all(userId) as { status: string; created_at: string; updated_at: string }[];

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setUTCHours(0, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() - i);
    const iso = d.toISOString().slice(0, 10);
    let created = 0;
    let completed = 0;
    for (const t of allUserTasks) {
      if (t.created_at.slice(0, 10) === iso) created++;
      if (t.status === 'Completed' && t.updated_at.slice(0, 10) === iso) completed++;
    }
    weeklyActivity.push({
      date: iso,
      label: dayNames[d.getUTCDay()],
      created,
      completed,
    });
  }

  res.status(200).json({
    totalTasks,
    completedTasks,
    pendingTasks,
    inProgressTasks,
    overdueTasks,
    completionRate,
    byPriority,
    byCategory: byCategory.map((c) => ({
      category: c.category,
      total: c.total,
      completed: c.completed || 0,
    })),
    recentTasks,
    upcomingDeadlines,
    weeklyActivity,
  });
});
