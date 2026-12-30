import { apiRequest } from './client'
import type { PageResult } from './workspace'

export type ProjectRole =
  'PROJECT_MANAGER' | 'FOREMAN' | 'BRIGADIER' | 'WORKER' | 'DEPARTMENT_HEAD' | 'DEPARTMENT_MEMBER'

export const roleLabels: Record<ProjectRole, string> = {
  PROJECT_MANAGER: 'Руководитель проекта',
  WORKER: 'Рабочий',
  FOREMAN: 'Прораб',
  BRIGADIER: 'Бригадир',
  DEPARTMENT_HEAD: 'Руководитель отдела',
  DEPARTMENT_MEMBER: 'Сотрудник отдела',
}

export type ProjectView = {
  id: string
  code: string
  name: string
  location: string | null
  planStartDate: string
  planEndDate: string
  role: ProjectRole | null
  admin: boolean
  timezone: string
  description: string | null
  memberId: string | null
  departmentName: string | null
  departmentId: string | null
}

const pending = new Map<string, Promise<unknown>>()

function dedupe<T>(key: string, load: () => Promise<T>): Promise<T> {
  const existing = pending.get(key)
  if (existing) return existing as Promise<T>
  const promise = load().finally(() => pending.delete(key))
  pending.set(key, promise)
  return promise
}

export function getProjects(userId: string, page = 0): Promise<PageResult<ProjectView>> {
  return dedupe(`projects:${userId}:${page}`, () =>
    apiRequest<PageResult<ProjectView>>('/api/v1/projects?page=' + page),
  )
}
export function getProject(id: string): Promise<ProjectView> {
  return apiRequest<ProjectView>('/api/v1/projects/' + encodeURIComponent(id))
}
