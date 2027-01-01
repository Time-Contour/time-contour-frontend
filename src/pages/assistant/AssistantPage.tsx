import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  chatContext,
  generationError,
  questionLimit,
  streamAssistantReply,
  type AssistantTurn,
} from '../../api/assistant'
import { BrandMark } from '../../components/brand/Logo'
import { Icon } from '../../components/ui/Icon'
import { useAppLayout } from '../../layouts/useAppLayout'
import { useGenerationQuota } from '../../hooks/useGenerationQuota'
import { ContextMeter } from './ContextMeter'
import { PromptExample } from './PromptExample'

const SCROLL_FOLLOW_THRESHOLD_PX = 48

type Exchange = {
  id: string
  question: string
  answer: string
  state: 'streaming' | 'complete' | 'interrupted'
}

export function AssistantPage() {
  const { notify, pendingQuestion, setPendingQuestion } = useAppLayout()
  const { label, exhausted, refresh, usage } = useGenerationQuota()
  const [exchanges, setExchanges] = useState<Exchange[]>([])
  const [prompt, setPrompt] = useState(pendingQuestion)
  const autoSubmit = useRef(Boolean(pendingQuestion))
  const controller = useRef<AbortController | null>(null)
  const conversation = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const follow = useRef(true)
  const busy = exchanges.at(-1)?.state === 'streaming'
  const history = exchanges
    .filter((exchange) => exchange.state === 'complete' && exchange.answer.trim())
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

  // Передаём вопрос только в памяти вкладки. Повторный вход в чат не повторяет генерацию.
  useEffect(() => {
    if (pendingQuestion) setPendingQuestion('')
  }, [pendingQuestion, setPendingQuestion])

  useEffect(() => {
    if (!autoSubmit.current || !usage) return
    autoSubmit.current = false
    if (exhausted || prompt.length > usage.maxMessageCharacters) return
    input.current?.form?.requestSubmit()
  }, [usage, exhausted, prompt])

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const question = prompt.trim()
    if (!question || controller.current || exhausted || !usage) return
    autoSubmit.current = false
    if (question.length > usage.maxMessageCharacters) {
      notify('Сократите вопрос до ' + usage.maxMessageCharacters + ' символов.')
      return
    }
    const active = new AbortController()
    controller.current = active
    follow.current = true
    const turns = chatContext(history, question, usage)
    const previous = exchanges.filter(
      (exchange) => exchange.state === 'complete' && exchange.answer.trim(),
    )
    const retainedCount = (turns.length - 1) / 2
    const retained = previous.slice(previous.length - retainedCount).map((exchange, index) => ({
      ...exchange,
      question: turns[index * 2].content,
      answer: turns[index * 2 + 1].content,
    }))
    const id = crypto.randomUUID()
    let answer = ''
    const show = (state: Exchange['state']) =>
      setExchanges([...retained, { id, question, answer, state }])
    show('streaming')
    setPrompt('')
    try {
      await streamAssistantReply(
        turns,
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
        <BrandMark />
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
          {(!usage || exhausted) && (
            <button
              type="button"
              className="assistant-quota-refresh"
              onClick={() => void refresh()}
            >
              Обновить лимит
            </button>
          )}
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
              <PromptExample
                onChoose={(example) => {
                  autoSubmit.current = false
                  setPrompt(example)
                  input.current?.focus()
                }}
              />
            )}
          </div>
        ) : (
          exchanges.map(({ id, question, answer, state }) => (
            <article className="assistant-exchange" key={id}>
              <p className="assistant-question">
                <span className="sr-only">Вы: </span>
                {question}
              </p>
              <div className="assistant-reply">
                <BrandMark />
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
      <div className="assistant-footer">
        <form className="assistant-composer" onSubmit={send}>
          <label className="sr-only" htmlFor="assistant-prompt">
            Ваш вопрос
          </label>
          <textarea
            id="assistant-prompt"
            ref={input}
            value={prompt}
            onChange={(event) => {
              autoSubmit.current = false
              setPrompt(event.target.value)
            }}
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
              <Icon name="close" size={18} /> <span>Остановить</span>
            </button>
          ) : (
            <button
              key="send"
              type="submit"
              className="button"
              aria-label="Отправить"
              disabled={!prompt.trim() || exhausted || !usage}
            >
              <Icon name="arrow" size={18} /> <span>Отправить</span>
            </button>
          )}
        </form>
        <ContextMeter history={history} question={contextQuestion} limits={usage} />
      </div>
    </section>
  )
}
