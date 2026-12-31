import { useState } from 'react'
import { Icon } from '../../components/ui/Icon'
import { useTypedExample } from '../../hooks/useTypedExample'

export function PromptExample({ onChoose }: { onChoose: (example: string) => void }) {
  const [focused, setFocused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const { phrase, text, typing } = useTypedExample(focused || hovered)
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
        {text}
        {typing && <span className="assistant-caret" />}
      </span>
      <Icon name="arrow" size={16} />
    </button>
  )
}
