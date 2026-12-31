import { useEffect, useState } from 'react'

const examples = [
  'Как сократить отставание от графика?',
  'Какие риски проверить в первую очередь?',
  'Как спланировать поставку материалов?',
]
const TYPE_MS = 48
const ERASE_MS = 24
const HOLD_MS = 2200
const NEXT_MS = 250

export function useTypedExample(paused: boolean) {
  const [frame, setFrame] = useState({ index: 0, count: 0, deleting: false })
  const [reduced, setReduced] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const phrase = examples[frame.index]
  const finished = frame.index === examples.length - 1 && frame.count === phrase.length

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (paused || reduced || finished) return
    const full = frame.count === phrase.length
    const empty = frame.count === 0
    const delay = frame.deleting ? (empty ? NEXT_MS : ERASE_MS) : full ? HOLD_MS : TYPE_MS
    const timer = window.setTimeout(() => {
      if (frame.deleting) {
        setFrame(
          empty
            ? { index: frame.index + 1, count: 0, deleting: false }
            : { ...frame, count: frame.count - 1 },
        )
      } else {
        setFrame(full ? { ...frame, deleting: true } : { ...frame, count: frame.count + 1 })
      }
    }, delay)
    return () => window.clearTimeout(timer)
  }, [frame, phrase, paused, reduced, finished])

  const typing = !reduced && !paused && !finished
  return { phrase, text: typing ? phrase.slice(0, frame.count) : phrase, typing }
}
