import { useState } from 'react'
import { ArrowUp } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { questionLimit } from '../../api/assistant'
import { BrandMark } from '../../components/brand/Logo'
import { useTypedExample } from '../../hooks/useTypedExample'
import { useAppLayout } from '../../layouts/useAppLayout'

export function HomeAssistant() {
  const navigate = useNavigate()
  const { setPendingQuestion } = useAppLayout()
  const [question, setQuestion] = useState('')
  const [focused, setFocused] = useState(false)
  const { text, typing } = useTypedExample(focused || Boolean(question))

  return (
    <form
      className="home-assistant panel"
      aria-label="Вопрос AI-ассистенту"
      onSubmit={(event) => {
        event.preventDefault()
        const message = question.trim()
        if (!message) return
        setPendingQuestion(message)
        void navigate('/assistant')
      }}
    >
      <label htmlFor="home-question">
        <BrandMark />
        Контур AI
      </label>
      <div className="home-question">
        {!question && !focused && (
          <span aria-hidden="true">
            {text}
            {typing && <span className="assistant-caret" />}
          </span>
        )}
        <textarea
          id="home-question"
          aria-label="Вопрос ассистенту"
          placeholder={focused ? 'Напишите вопрос…' : ''}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          rows={2}
          maxLength={questionLimit}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(event) => {
            if (
              event.key === 'Enter' &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing &&
              !window.matchMedia('(pointer: coarse)').matches
            ) {
              event.preventDefault()
              event.currentTarget.form?.requestSubmit()
            }
          }}
        />
      </div>
      <div className="home-assistant-footer">
        <span className="home-assistant-hint">Enter — отправить · Shift+Enter — новая строка</span>
        <button
          type="submit"
          className="home-send"
          aria-label="Отправить вопрос"
          disabled={!question.trim()}
        >
          <span>Отправить</span>
          <ArrowUp size={17} aria-hidden />
        </button>
      </div>
    </form>
  )
}
