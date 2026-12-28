import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { streamAssistantReply, type AssistantTurn } from '../../api/assistant'
import { Icon } from '../../components/ui/Icon'

export function AssistantPage() {
  const [messages, setMessages] = useState<AssistantTurn[]>([])
  const [prompt, setPrompt] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const controller = useRef<AbortController | null>(null)
  const bottom = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages])

  useEffect(() => () => controller.current?.abort(), [])

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const content = prompt.trim()
    if (!content || busy) return
    const nextMessages: AssistantTurn[] = [...messages, { role: 'user', content }]
    setMessages([...nextMessages, { role: 'assistant', content: '' }])
    setPrompt('')
    setError('')
    setBusy(true)
    const activeController = new AbortController()
    controller.current = activeController
    try {
      await streamAssistantReply(nextMessages.slice(-20), (token) => {
        setMessages((current) => {
          const updated = [...current]
          const last = updated[updated.length - 1]
          if (last?.role === 'assistant') updated[updated.length - 1] = { ...last, content: last.content + token }
          return updated
        })
      }, activeController.signal)
    } catch (cause) {
      if (!activeController.signal.aborted) {
        const message = cause instanceof Error ? cause.message : 'Не удалось получить ответ.'
        setError(message)
        setMessages((current) => current.at(-1)?.content ? current : current.slice(0, -1))
      }
    } finally {
      if (controller.current === activeController) {
        controller.current = null
        setBusy(false)
      }
    }
  }

  function stop() {
    controller.current?.abort()
    controller.current = null
    setBusy(false)
  }

  function clearChat() {
    if (busy) return
    setMessages([])
    setError('')
  }

  return (
    <section className="assistant-page" aria-label="AI-ассистент">
      <div className="assistant-intro">
        <div className="assistant-mark"><Icon name="sparkles" size={22} /></div>
        <div>
          <h2>Помощник по строительному проекту</h2>
          <p>Задавайте вопросы о планировании, сроках, зависимостях и управлении рисками.</p>
        </div>
        <button className="button button-secondary assistant-clear" onClick={clearChat} disabled={busy || messages.length === 0}>
          Новый чат
        </button>
      </div>
      <div className="assistant-disclaimer">
        Ассистент пока отвечает на основе контекста диалога, а не напрямую читает данные выбранного объекта.
        Проверяйте рекомендации по фактическим данным системы.
      </div>
      <div className="assistant-conversation" aria-live="polite" aria-relevant="additions text">
        {messages.length === 0 ? (
          <div className="assistant-empty">
            <Icon name="sparkles" size={34} />
            <h3>С чего начнём?</h3>
            <p>Например: «Как оценить влияние задержки поставки на критический путь?»</p>
          </div>
        ) : messages.map((message, index) => (
          <article className={`assistant-message ${message.role}`} key={index}>
            <span className="assistant-message-label">{message.role === 'user' ? 'Вы' : 'Контур AI'}</span>
            <p>{message.content || (busy && index === messages.length - 1 ? 'Печатает…' : '')}</p>
          </article>
        ))}
        <div ref={bottom} />
      </div>
      {error && <p className="assistant-error" role="alert">{error}</p>}
      <form className="assistant-composer" onSubmit={send}>
        <label className="sr-only" htmlFor="assistant-prompt">Ваш вопрос</label>
        <textarea
          id="assistant-prompt"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="Напишите вопрос…"
          rows={2}
          maxLength={4000}
          disabled={busy}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              event.currentTarget.form?.requestSubmit()
            }
          }}
        />
        {busy ? (
          <button type="button" className="button button-secondary assistant-stop" onClick={stop}>
            <Icon name="close" size={17} /> Остановить
          </button>
        ) : (
          <button type="submit" className="button button-primary" disabled={!prompt.trim()}>
            <Icon name="arrow" size={17} /> Отправить
          </button>
        )}
      </form>
      <p className="assistant-hint">Enter — отправить · Shift + Enter — новая строка</p>
    </section>
  )
}
