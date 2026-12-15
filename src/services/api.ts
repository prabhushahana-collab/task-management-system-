import axios from 'axios';
import type {
  ApiErrorShape,
  DashboardStats,
  Task,
  TaskInput,
  TaskQueryParams,
  User,
} from '../types';

let inMemoryBearerToken: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryBearerToken = token;
}

export const apiClient = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
});

apiClient.interceptors.request.use((config) => {
  if (inMemoryBearerToken) {
    config.headers.Authorization = `Bearer ${inMemoryBearerToken}`;
  }
  return config;
});

export function extractApiError(err: unknown): ApiErrorShape {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { error?: string; fieldErrors?: Record<string, string> }
      | undefined;
    return {
      message: data?.error || err.message || 'Something went wrong. Please try again.',
      fieldErrors: data?.fieldErrors,
      status: err.response?.status,
    };
  }
  if (err instanceof Error) {
    return { message: err.message };
  }
  return { message: 'An unexpected error occurred.' };
}

export const authApi = {
  async register(payload: { username: string; email: string; password: string }) {
    const { data } = await apiClient.post<{ user: User; token: string; message: string }>(
      '/register',
      payload
    );
    setAuthToken(data.token);
    return data;
  },

  async login(payload: { email: string; password: string }) {
    const { data } = await apiClient.post<{ user: User; token: string; message: string }>(
      '/login',
      payload
    );
    setAuthToken(data.token);
    return data;
  },

  async logout() {
    try {
      await apiClient.post('/logout');
    } finally {
      setAuthToken(null);
    }
  },

  async me() {
    const { data } = await apiClient.get<{ user: User }>('/me');
    return data.user;
  },

  async updateProfile(
    payload: Partial<
      Pick<User, 'username' | 'bio' | 'role' | 'timezone' | 'theme_preference' | 'default_priority'>
    >
  ) {
    const { data } = await apiClient.put<{ user: User; message: string }>('/me', payload);
    return data;
  },

  async updatePassword(payload: { currentPassword: string; newPassword: string }) {
    const { data } = await apiClient.put<{ token: string; message: string }>(
      '/me/password',
      payload
    );
    setAuthToken(data.token);
    return data;
  },
};

export const tasksApi = {
  async list(params?: TaskQueryParams) {
    const { data } = await apiClient.get<{ tasks: Task[]; categories: string[] }>('/tasks', {
      params,
    });
    return data;
  },

  async getById(id: number | string) {
    const { data } = await apiClient.get<{ task: Task }>(`/tasks/${id}`);
    return data.task;
  },

  async create(payload: TaskInput) {
    const { data } = await apiClient.post<{ task: Task; message: string }>('/tasks', payload);
    return data;
  },

  async update(id: number, payload: Partial<TaskInput> & { position?: number }) {
    const { data } = await apiClient.put<{ task: Task; message: string }>(`/tasks/${id}`, payload);
    return data;
  },

  async remove(id: number) {
    const { data } = await apiClient.delete<{ message: string }>(`/tasks/${id}`);
    return data;
  },
};

export const dashboardApi = {
  async getStats() {
    const { data } = await apiClient.get<DashboardStats>('/dashboard/stats');
    return data;
  },
};
