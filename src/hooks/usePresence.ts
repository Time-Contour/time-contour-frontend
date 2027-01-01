import { useEffect, useState } from 'react'

/** Длительность анимации закрытия диалогов и всплывающих панелей. */
export const DIALOG_EXIT_MS = 180

/**
 * Удерживает условно смонтированный диалог в DOM, пока завершается его анимация закрытия.
 * Возвращает признак монтирования и флаг закрытия для атрибута `data-closing`.
 */
export function usePresence(visible: boolean, duration = DIALOG_EXIT_MS) {
  const [mounted, setMounted] = useState(visible)

  useEffect(() => {
    if (visible) {
      if (mounted) return
      const frame = window.requestAnimationFrame(() => setMounted(true))
      return () => window.cancelAnimationFrame(frame)
    }
    if (!mounted) return
    const timer = window.setTimeout(() => setMounted(false), duration)
    return () => window.clearTimeout(timer)
  }, [visible, mounted, duration])

  return { mounted: visible || mounted, closing: !visible && mounted }
}
