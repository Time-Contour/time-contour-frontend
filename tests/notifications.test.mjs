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

const feed = (
  items,
  total = items.length,
  unread = items.filter((item) => !item?.read).length,
) => ({ items, total, unread })

async function harness(responses) {
  const requests = []
  const context = vm.createContext({ Date })
  const client = new vm.SyntheticModule(
    ['api', 'apiRequest'],
    function () {
      this.setExport('api', async (path, signal) => {
        if (signal?.aborted) throw signal.reason
        requests.push({ path, signal, method: 'GET' })
        const response = responses.shift()
        if (response instanceof Error) throw response
        return response
      })
      this.setExport('apiRequest', async (path, options) => {
        requests.push({
          path,
          method: options?.method || 'GET',
          ...(options?.body ? { body: JSON.parse(JSON.stringify(options.body)) } : {}),
        })
        return responses.shift()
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
  return {
    load: module.namespace.getNotifications,
    markRead: module.namespace.markNotificationRead,
    markSeen: module.namespace.markNotificationsSeen,
    merge: module.namespace.mergeNotificationPages,
    requests,
  }
}

test('notifications are requested again every time without a local cache', async () => {
  const h = await harness([feed([notification], 21, 21), feed([])])
  assert.equal((await h.load()).items.length, 1)
  assert.equal((await h.load()).items.length, 0)
  assert.equal(h.requests.length, 2)
  assert.equal(
    h.requests.every((request) => request.path === '/api/v1/notifications?page=0'),
    true,
  )
})

test('later notification pages preserve order, deduplicate and never revert read state', async () => {
  const { merge } = await harness([])
  const items = merge(
    [{ ...notification, read: true }],
    [notification, { ...notification, id: 'notice-2' }],
  )
  assert.equal(items.length, 2)
  assert.equal(items[0].id, 'notice-1')
  assert.equal(items[0].read, true)
  assert.equal(items[1].id, 'notice-2')
})

test('notification contract accepts optional kind and preserves server read status', async () => {
  const h = await harness([
    feed([notification, { ...notification, id: 'notice-2', kind: 'success', read: true }], 21, 20),
  ])
  const controller = new AbortController()
  const data = await h.load(1, controller.signal)
  assert.equal(data.items[0].read, false)
  assert.equal(data.items[1].read, true)
  assert.equal(h.requests[0].signal, controller.signal)
  assert.equal(h.requests[0].path, '/api/v1/notifications?page=1')
  assert.equal(data.total, 21)
  assert.equal(data.unread, 20)
})

test('malformed notification payloads fail instead of appearing as an empty list', async () => {
  for (const payload of [
    { message: 'wrong shape' },
    feed([null]),
    feed([{ ...notification, createdAt: 'invalid' }]),
    feed([{ ...notification, read: 'false' }]),
    feed([{ ...notification, kind: 'unexpected' }]),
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
  await assert.rejects(h.load(1, controller.signal), (error) => error === controller.signal.reason)
  assert.equal(h.requests.length, 1)
})

test('notifications can be marked as read through the authenticated PATCH endpoint', async () => {
  const h = await harness([])
  await h.markRead('notice-1')
  assert.deepEqual(h.requests, [
    {
      path: '/api/v1/notifications/notice-1/read',
      method: 'PATCH',
    },
  ])
})

test('visible notifications are marked in one batch with server unread count', async () => {
  const h = await harness([{ unread: 3 }])
  assert.equal(await h.markSeen(['notice-1', 'notice-2']), 3)
  assert.deepEqual(h.requests, [
    {
      path: '/api/v1/notifications/read',
      method: 'PATCH',
      body: { ids: ['notice-1', 'notice-2'] },
    },
  ])
})
