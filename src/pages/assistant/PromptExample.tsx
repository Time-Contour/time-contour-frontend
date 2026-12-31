import { useEffect, useState } from 'react'
import { Icon } from '../../components/ui/Icon'

const examples = [
  'Как сократить отставание от графика?',
  'Какие риски проверить в первую очередь?',
  'Как спланировать поставку материалов?',
]
const TYPE_MS = 48
const ERASE_MS = 24
const HOLD_MS = 2200
const NEXT_MS = 250

export function PromptExample({ onChoose }: { onChoose: (example: string) => void }) {
  const [frame, setFrame] = useState({ index: 0, count: 0, deleting: false })
  const [focused, setFocused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const paused = focused || hovered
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

  return (
    <button
      type="button"
      className="assistant-example"
      onClick={() => onChoose(phrase)}
      aria-label={'Подставить вопрос: ' + phrase}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <span aria-hidden="true">
        {paused || reduced || finished ? phrase : phrase.slice(0, frame.count)}
        {!reduced && !paused && !finished && <span className="assistant-caret" />}
      </span>
      <Icon name="arrow" size={16} />
    </button>
  )
}
