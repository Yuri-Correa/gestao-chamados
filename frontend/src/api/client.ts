import type {
  AdminUser,
  AssigneeOption,
  CreateTicketCategoryPayload,
  CreateUserPayload,
  DashboardStats,
  LoginResponse,
  Notification,
  ReportsOverview,
  SlaSetting,
  TicketCategoryAdminItem,
  TicketCategoryTreeItem,
  TicketDetail,
  TicketSummary,
  UpdateTicketCategoryPayload,
  UpdateUserPayload,
  User,
} from '../types'

const API_BASE = import.meta.env.VITE_API_URL ?? ''
const TOKEN_KEY = 'gestao_chamados_token'

function buildUrl(path: string): string {
  const base = API_BASE.replace(/\/$/, '')
  return `${base}/api/v1${path}`
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  skipAuth = false,
): Promise<T> {
  const headers = new Headers(options.headers)

  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  if (!skipAuth) {
    const token = getStoredToken()
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
  }

  const response = await fetch(buildUrl(path), { ...options, headers })

  if (response.status === 401) {
    setStoredToken(null)
    window.dispatchEvent(new CustomEvent('auth:unauthorized'))
  }

  if (!response.ok) {
    let message = `Erro ${response.status}`
    try {
      const body = (await response.json()) as { message?: string; title?: string }
      message = body.message ?? body.title ?? message
    } catch {
      /* ignore */
    }
    throw new Error(message)
  }

  if (response.status === 204) {
    return undefined as T
  }

  const contentType = response.headers.get('Content-Type') ?? ''
  if (contentType.includes('application/json')) {
    return response.json() as Promise<T>
  }

  return response as unknown as T
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      request<LoginResponse>(
        '/auth/login',
        { method: 'POST', body: JSON.stringify({ email, password }) },
        true,
      ),
    me: () => request<User>('/auth/me'),
    forgotPassword: (email: string) =>
      request<{ message: string }>(
        '/auth/forgot-password',
        { method: 'POST', body: JSON.stringify({ email }) },
        true,
      ),
    resetPassword: (token: string, newPassword: string) =>
      request<{ message: string }>(
        '/auth/reset-password',
        { method: 'POST', body: JSON.stringify({ token, newPassword }) },
        true,
      ),
  },

  tickets: {
    list: (params?: Record<string, string>) => {
      const qs = params ? `?${new URLSearchParams(params)}` : ''
      return request<TicketSummary[]>(`/tickets${qs}`)
    },
    get: (id: string) => request<TicketDetail>(`/tickets/${id}`),
    create: (body: {
      title: string
      description: string
      categoryItemId: string
      priority?: string
    }) =>
      request<TicketDetail>('/tickets', { method: 'POST', body: JSON.stringify(body) }),
    createPublic: (body: {
      title: string
      description: string
      categoryItemId: string
      priority?: string
      contactName: string
      contactEmail: string
      contactPhone?: string
    }) =>
      request<{ number: number; id: string; message: string }>(
        '/tickets/public',
        { method: 'POST', body: JSON.stringify(body) },
        true,
      ),
    update: (id: string, body: Record<string, unknown>) =>
      request<TicketDetail>(`/tickets/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    addComment: (id: string, content: string) =>
      request<TicketDetail>(`/tickets/${id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content }),
      }),
    uploadAttachment: async (id: string, file: File): Promise<void> => {
      const form = new FormData()
      form.append('file', file)
      await request<void>(`/tickets/${id}/attachments`, { method: 'POST', body: form })
    },
  },

  users: {
    list: () => request<AdminUser[]>('/users'),
    assignees: () => request<AssigneeOption[]>(`/users/assignees`),
    create: (body: CreateUserPayload) =>
      request<AdminUser>('/users', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: UpdateUserPayload) =>
      request<AdminUser>(`/users/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    softDelete: (id: string, currentPassword: string) =>
      request<void>(`/users/${id}`, {
        method: 'DELETE',
        body: JSON.stringify({ currentPassword }),
      }),
  },

  ticketCategories: {
    listActiveTree: () => request<TicketCategoryTreeItem[]>('/ticket-categories', {}, true),
    listAllSettings: () => request<TicketCategoryAdminItem[]>('/settings/ticket-categories'),
    create: (body: CreateTicketCategoryPayload) =>
      request<TicketCategoryAdminItem>('/settings/ticket-categories', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
    update: (id: string, body: UpdateTicketCategoryPayload) =>
      request<TicketCategoryAdminItem>(`/settings/ticket-categories/${id}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      }),
    remove: (id: string) =>
      request<void>(`/settings/ticket-categories/${id}`, {
        method: 'DELETE',
      }),
  },

  notifications: {
    list: () => request<Notification[]>('/notifications'),
    markRead: (id: string) =>
      request<void>(`/notifications/${id}/read`, { method: 'PATCH' }),
  },

  reports: {
    overview: () => request<ReportsOverview>('/reports/overview'),
  },

  settings: {
    getSla: () => request<SlaSetting[]>('/settings/sla'),
    updateSla: async (settings: SlaSetting[]) => {
      const updated = await request<SlaSetting[] | undefined>('/settings/sla', {
        method: 'PUT',
        body: JSON.stringify(settings),
      })
      return updated ?? settings
    },
  },

  dashboard: {
    stats: (role?: string) =>
      request<DashboardStats>(`/dashboard/stats${role ? `?role=${role}` : ''}`),
  },
}
