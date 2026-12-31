import { useOutletContext } from 'react-router-dom'
import type { UserProfile } from '../api/users'
import type { ProjectView } from '../api/construction'

export type AppLayoutContext = {
  pendingQuestion: string
  setPendingQuestion: (value: string) => void
  user: UserProfile | null
  profileLoading: boolean
  profileError: string
  reloadProfile: () => void
  notify: (message: string, tone?: 'success' | 'error') => void
  projects: ProjectView[]
  selectedProjectId: string | null
  selectedProject: ProjectView | null
  selectProject: (projectId: string) => void
  projectLoading: boolean
  projectError: string
  projectTotal: number
  reloadProjects: () => Promise<void>
}

export function useAppLayout() {
  return useOutletContext<AppLayoutContext>()
}
