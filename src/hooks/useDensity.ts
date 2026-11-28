import { useState } from 'react'
export type Density = 'comfortable' | 'compact'
const storageKey = 'time-contour:density'
function loadDensity(): Density {
  try {
    return localStorage.getItem(storageKey) === 'compact' ? 'compact' : 'comfortable'
  } catch {
    return 'comfortable'
  }
}
export function useDensity() {
  const [density, setDensity] = useState<Density>(loadDensity)
  function changeDensity(value: Density) {
    setDensity(value)
    try {
      localStorage.setItem(storageKey, value)
    } catch {
      /* The setting still applies for this session. */
    }
  }
  return [density, changeDensity] as const
}
