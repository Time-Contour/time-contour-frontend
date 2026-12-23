import { test } from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'

const source = ts.transpileModule(
  await readFile(new URL('../src/api/notifications.ts', import.meta.url), 'utf8'),
  {
    compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext },
  },
).outputText

const notification = {
  id: 'notice-1',
  message: 'A new notification',
  createdAt: '2027-01-01T10:00:00Z',
  read: false,
}

async function harness(responses) {
  const requests = []
  const context = vm.createContext({ Date })
  const client = new vm.SyntheticModule(
    ['api'],
    function () {
      this.setExport('api', async (path, signal) => {
        if (signal?.aborted) throw signal.reason
        requests.push({ path, signal })
        const response = responses.shift()
        if (response instanceof Error) throw response
        return response
      })
    },
    { context },
  )
  const module = new vm.SourceTextModule(source, { context })
  await module.link((path) => {
    assert.equal(path, './client')
    return client
  })
  await module.evaluate()
  return { load: module.namespace.getNotifications, requests }
}

test('notifications are requested again every time without a local cache', async () => {
  const h = await harness([[notification], []])
  assert.equal((await h.load()).length, 1)
  assert.equal((await h.load()).length, 0)
  assert.equal(h.requests.length, 2)
  assert.equal(
    h.requests.every((request) => request.path === '/api/v1/notifications'),
    true,
  )
})

test('notification contract accepts optional kind and preserves server read status', async () => {
  const h = await harness([
    [notification, { ...notification, id: 'notice-2', kind: 'success', read: true }],
  ])
  const controller = new AbortController()
  const data = await h.load(controller.signal)
  assert.equal(data[0].read, false)
  assert.equal(data[1].read, true)
  assert.equal(h.requests[0].signal, controller.signal)
})

test('malformed notification payloads fail instead of appearing as an empty list', async () => {
  for (const payload of [
    { message: 'wrong shape' },
    [null],
    [{ ...notification, createdAt: 'invalid' }],
    [{ ...notification, read: 'false' }],
    [{ ...notification, kind: 'unexpected' }],
  ]) {
    const h = await harness([payload])
    await assert.rejects(h.load(), /ответ сервера/)
  }
})

test('request failures and cancellation propagate to the panel loader', async () => {
  const failure = new Error('Backend unavailable')
  const h = await harness([failure])
  await assert.rejects(h.load(), (error) => error === failure)
  const controller = new AbortController()
  controller.abort()
  await assert.rejects(h.load(controller.signal), (error) => error === controller.signal.reason)
  assert.equal(h.requests.length, 1)
})
