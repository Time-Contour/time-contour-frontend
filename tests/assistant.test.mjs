import { test } from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'

const source = ts.transpileModule(
  await readFile(new URL('../src/api/assistant.ts', import.meta.url), 'utf8'),
  { compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext } },
).outputText

async function harness(data = '', status = 200) {
  class HttpError extends Error {
    constructor(status, message) {
      super(message)
      this.status = status
    }
  }
  const context = vm.createContext({
    TextDecoder,
    fetch: async () =>
      new Response(
        new ReadableStream({
          start(controller) {
            // Split both UTF-8 characters and SSE delimiters.
            for (const byte of new TextEncoder().encode(data))
              controller.enqueue(Uint8Array.of(byte))
            controller.close()
          },
        }),
        { status },
      ),
  })
  const exports = {
    getAccessToken: async () => 'test',
    invalidateSession() {},
    apiOrigin: '',
    HttpError,
  }
  const dependencies = new vm.SyntheticModule(
    Object.keys(exports),
    function () {
      for (const [key, value] of Object.entries(exports)) this.setExport(key, value)
    },
    { context },
  )
  const module = new vm.SourceTextModule(source, { context })
  await module.link(() => dependencies)
  await module.evaluate()
  return module.namespace
}

test('only completed nonempty exchanges fit the server limits', async () => {
  const { chatContext } = await harness()
  const turns = []
  for (let i = 0; i < 16; i++) {
    turns.push({ role: 'user', content: 'Q' + i }, { role: 'assistant', content: 'A' + i })
  }
  turns.push({ role: 'user', content: 'cancelled' }, { role: 'assistant', content: '  ' })
  const short = chatContext(turns, 'Next')
  assert.equal(short.length, 19)
  assert.equal(short.at(-2).content, 'A15')
  turns.push(
    { role: 'user', content: 'long' },
    { role: 'assistant', content: 'я'.repeat(3999) + '🚀' },
  )
  const long = chatContext(turns, 'b'.repeat(4000), {
    contextMaxCharacters: 16000,
    maxMessageCharacters: 4000,
    maxMessages: 20,
  })
  assert.equal(long.at(-2).content.length, 3999)
  assert(long.every((t) => t.content.trim() && t.content.length <= 4000))
  assert(long.reduce((n, t) => n + t.content.length, 0) <= 16000)
  const small = chatContext(turns, 'Вопрос', {
    contextMaxCharacters: 4000,
    maxMessageCharacters: 4000,
    maxMessages: 20,
  })
  assert.equal(small.length, 1)
})

test('context meter uses the outgoing request budget, not full displayed history', async () => {
  const { chatContext, contextUsage } = await harness()
  const limits = { contextMaxCharacters: 4000, maxMessageCharacters: 4000, maxMessages: 20 }
  const history = [
    { role: 'user', content: 'a'.repeat(1000) },
    { role: 'assistant', content: 'b'.repeat(3000) },
    { role: 'user', content: 'Здравствуйте' },
    { role: 'assistant', content: 'Ответ' },
  ]
  const question = 'Новый вопрос 🚀'
  const context = contextUsage(history, question, limits)
  assert.equal(
    context.used,
    chatContext(history, question, limits).reduce((n, t) => n + t.content.length, 0),
  )
  assert.equal(context.maximum, 4000)
  assert.equal(context.omittedExchanges, 1)
  assert.equal(contextUsage([], '', limits).used, 0)
  assert.equal(contextUsage([], 'x'.repeat(4000), limits).used, 4000)
})

test('SSE keeps standalone spaces, indentation, newlines and Cyrillic', async () => {
  const pieces = ['План', ' ', 'работ\n', '  «Этап»']
  const events = pieces.map(
    (text) => 'event:token\r\ndata: ' + JSON.stringify({ text }) + '\r\n\r\n',
  )
  const { streamAssistantReply } = await harness(
    events.join('') + 'event:done\ndata: {"text":"ok"}\n\n',
  )
  let answer = ''
  await streamAssistantReply(
    [],
    (t) => {
      answer += t
    },
    new AbortController().signal,
  )
  assert.equal(answer, pieces.join(''))
})

test('premature EOF and provider errors never masquerade as success', async () => {
  for (const data of [
    'event:token\ndata: {"text":"половина"}\n\n',
    'event:error\ndata: private\n\n',
    'event:done\ndata: ok\n\n',
  ]) {
    const { streamAssistantReply, generationError } = await harness(data)
    await assert.rejects(
      streamAssistantReply([], () => {}, new AbortController().signal),
      (e) => generationError(e) === 'Не удалось получить ответ. Попробуйте ещё раз.',
    )
  }
})

test('429 shows the reset time without exposing server diagnostics', async () => {
  const { streamAssistantReply, generationError } = await harness('private', 429)
  await assert.rejects(
    streamAssistantReply([], () => {}, new AbortController().signal),
    (e) =>
      e.status === 429 &&
      generationError(e).includes('00:00') &&
      !generationError(e).includes('private'),
  )
})
