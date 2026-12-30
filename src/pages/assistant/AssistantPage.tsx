import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  chatContext,
  generationError,
  questionLimit,
  streamAssistantReply,
  type AssistantTurn,
} from '../../api/assistant'
import { Icon } from '../../components/ui/Icon'
import { useAppLayout } from '../../layouts/useAppLayout'
import { useGenerationQuota } from '../../hooks/useGenerationQuota'
import { ContextMeter } from './ContextMeter'

const SCROLL_FOLLOW_THRESHOLD_PX = 48

type Exchange = {
  question: string
  answer: string
  state: 'streaming' | 'complete' | 'interrupted'
}

export function AssistantPage() {
  const { notify } = useAppLayout()
  const { label, exhausted, refresh, usage } = useGenerationQuota()
  const [exchanges, setExchanges] = useState<Exchange[]>([])
  const [prompt, setPrompt] = useState('')
  const controller = useRef<AbortController | null>(null)
  const conversation = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const follow = useRef(true)
  const busy = exchanges.at(-1)?.state === 'streaming'
  const history = exchanges
    .filter((exchange) => exchange.state === 'complete')
    .flatMap<AssistantTurn>((exchange) => [
      { role: 'user', content: exchange.question },
      { role: 'assistant', content: exchange.answer },
    ])
  const contextQuestion = busy ? (exchanges.at(-1)?.question ?? '') : prompt.trim()

  useLayoutEffect(() => {
    const panel = conversation.current
    if (panel && follow.current) panel.scrollTop = panel.scrollHeight
  }, [exchanges])

  useEffect(
    () => () => {
      controller.current?.abort()
      controller.current = null
    },
    [],
  )

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const question = prompt.trim()
    if (!question || controller.current || exhausted) return
    const active = new AbortController()
    controller.current = active
    follow.current = true
    let answer = ''
    const show = (state: Exchange['state']) =>
      setExchanges([...exchanges, { question, answer, state }])
    show('streaming')
    setPrompt('')
    try {
      await streamAssistantReply(
        chatContext(history, question, usage ?? undefined),
        (token) => {
          if (active.signal.aborted) return
          answer += token
          show('streaming')
        },
        active.signal,
      )
      if (controller.current === active) show('complete')
    } catch (cause) {
      if (controller.current !== active) return
      if (answer.trim()) show('interrupted')
      else setExchanges(exchanges)
      setPrompt(question)
      if (!active.signal.aborted) notify(generationError(cause))
    } finally {
      if (controller.current === active) {
        controller.current = null
        void refresh()
      }
    }
  }

  return (
    <section className="assistant-page" aria-labelledby="assistant-heading">
      <header className="assistant-intro">
        <Icon name="sparkles" size={23} />
        <div>
          <h1 id="assistant-heading">AI-ассистент</h1>
          <span
            className="generation-count"
            role="status"
            title="Генерации на сегодня. Обновление в 00:00 по Москве"
          >
            {label}
            {usage && !exhausted && <span className="assistant-unit"> генераций на сегодня</span>}
          </span>
        </div>
        <button
          className="button button-secondary assistant-clear"
          onClick={() => {
            setExchanges([])
            setPrompt('')
            input.current?.focus()
          }}
          disabled={busy || !exchanges.length}
        >
          <Icon name="plus" size={17} /> Новый чат
        </button>
      </header>
      <div
        className="assistant-conversation"
        ref={conversation}
        role="log"
        aria-label="Диалог"
        aria-busy={busy}
        onScroll={(event) => {
          const panel = event.currentTarget
          follow.current =
            panel.scrollHeight - panel.clientHeight - panel.scrollTop < SCROLL_FOLLOW_THRESHOLD_PX
        }}
      >
        {!exchanges.length ? (
          <div className="assistant-empty">
            <h2>{exhausted ? 'На сегодня всё' : 'С чего начнём?'}</h2>
            {exhausted ? (
              <p>Лимит обновится в полночь по Москве.</p>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPrompt('Как сократить отставание от графика?')
                  input.current?.focus()
                }}
              >
                Как сократить отставание от графика? <Icon name="arrow" size={16} />
              </button>
            )}
          </div>
        ) : (
          exchanges.map(({ question, answer, state }, index) => (
            <article className="assistant-exchange" key={index}>
              <p className="assistant-question">
                <span className="sr-only">Вы: </span>
                {question}
              </p>
              <div className="assistant-reply">
                <Icon name="sparkles" size={18} />
                <div>
                  <p>
                    <span className="sr-only">Ассистент: </span>
                    {answer || 'Печатает…'}
                  </p>
                  {state === 'interrupted' && <small>Ответ прерван</small>}
                </div>
              </div>
            </article>
          ))
        )}
      </div>
      <form className="assistant-composer" onSubmit={send}>
        <label className="sr-only" htmlFor="assistant-prompt">
          Ваш вопрос
        </label>
        <textarea
          id="assistant-prompt"
          ref={input}
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder={exhausted ? 'Лимит исчерпан' : 'Напишите вопрос…'}
          rows={1}
          maxLength={usage?.maxMessageCharacters ?? questionLimit}
          readOnly={busy || exhausted}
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
        {busy ? (
          <button
            key="stop"
            type="button"
            className="button button-secondary"
            aria-label="Остановить"
            onClick={() => controller.current?.abort()}
          >
            <Icon name="close" size={20} /> <span>Остановить</span>
          </button>
        ) : (
          <button
            key="send"
            type="submit"
            className="button"
            aria-label="Отправить"
            disabled={!prompt.trim() || exhausted}
          >
            <Icon name="arrow" size={20} /> <span>Отправить</span>
          </button>
        )}
      </form>
      <ContextMeter history={history} question={contextQuestion} limits={usage} />
    </section>
  )
}
