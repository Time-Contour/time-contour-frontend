import { api, apiRequest } from './client'

export type NotificationDto = {
  id: string
  message: string
  createdAt: string
  read: boolean
  kind?: 'info' | 'success' | 'error'
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  await apiRequest<void>(`/api/v1/notifications/${encodeURIComponent(notificationId)}/read`, {
    method: 'PATCH',
  })
}

export async function markNotificationsSeen(ids: string[]): Promise<number> {
  const result = await apiRequest<{ unread: number }>('/api/v1/notifications/read', {
    method: 'PATCH',
    body: { ids },
  })
  if (!Number.isSafeInteger(result.unread) || result.unread < 0)
    throw new Error('Invalid unread count')
  return result.unread
}

export type NotificationFeed = { items: NotificationDto[]; total: number; unread: number }

/** Merge offset pages without duplicating notifications; never revert a locally read item. */
export function mergeNotificationPages(previous: NotificationDto[], next: NotificationDto[]) {
  const byId = new Map(previous.map((item) => [item.id, item]))
  for (const item of next) {
    const existing = byId.get(item.id)
    byId.set(item.id, existing?.read ? { ...item, read: true } : item)
  }
  return [...byId.values()]
}

export async function getNotifications(page = 0, signal?: AbortSignal): Promise<NotificationFeed> {
  const data = await api<NotificationFeed>('/api/v1/notifications?page=' + page, signal)
  if (
    !data ||
    !Number.isSafeInteger(data.total) ||
    data.total < 0 ||
    !Number.isSafeInteger(data.unread) ||
    data.unread < 0 ||
    data.unread > data.total ||
    !Array.isArray(data.items) ||
    data.items.length > data.total ||
    !data.items.every(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.message === 'string' &&
        typeof item.createdAt === 'string' &&
        Number.isFinite(Date.parse(item.createdAt)) &&
        typeof item.read === 'boolean' &&
        (item.kind === undefined || ['info', 'success', 'error'].includes(item.kind)),
    )
  ) {
    throw new Error('Некорректный ответ сервера уведомлений.')
  }
  return data
}
