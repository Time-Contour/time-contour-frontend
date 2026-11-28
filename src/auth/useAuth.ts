import { useSyncExternalStore } from 'react'
import { getSession, subscribe } from './session'
export function useAuth() {
  return useSyncExternalStore(subscribe, getSession)
}
