import { useOutletContext } from 'react-router-dom'
import type { Identity } from '../auth/session'
import type { Density } from '../hooks/useDensity'
export type AppLayoutContext = {
  user: Identity
  density: Density
  setDensity: (value: Density) => void
  notify: (message: string) => void
}
export function useAppLayout() {
  return useOutletContext<AppLayoutContext>()
}
