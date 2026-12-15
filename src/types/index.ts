export type TaskPriority = 'Low' | 'Medium' | 'High';
export type TaskStatus = 'To Do' | 'In Progress' | 'Completed';
export type ThemePreference = 'light' | 'dark' | 'system';

export interface User {
  id: number;
  username: string;
  email: string;
  bio: string;
  role: string;
  timezone: string;
  theme_preference: ThemePreference;
  default_priority: TaskPriority;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: number;
  user_id: number;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  category: string;
  due_date: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface TaskInput {
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  category: string;
  due_date: string | null;
}

export interface TaskQueryParams {
  search?: string;
  status?: string;
  priority?: string;
  category?: string;
  sort?: 'newest' | 'oldest' | 'due_asc' | 'priority_desc';
}

export interface CategoryBreakdown {
  category: string;
  total: number;
  completed: number;
}

export interface WeeklyActivityPoint {
  date: string;
  label: string;
  created: number;
  completed: number;
}

export interface DashboardStats {
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  overdueTasks: number;
  completionRate: number;
  byPriority: Record<TaskPriority, number>;
  byCategory: CategoryBreakdown[];
  recentTasks: Task[];
  upcomingDeadlines: Task[];
  weeklyActivity: WeeklyActivityPoint[];
}

export interface ApiErrorShape {
  message: string;
  fieldErrors?: Record<string, string>;
  status?: number;
}
