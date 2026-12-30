import { test } from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'
const sourceNames = {
  auth: 'auth/session',
  storage: 'auth/token-storage',
  http: 'api/http',
  api: 'api/client',
  profile: 'api/user-profile-resource',
  users: 'api/users',
}
const sources = Object.fromEntries(
  await Promise.all(
    Object.entries(sourceNames).map(async ([name, path]) => [
      name,
      ts.transpileModule(await readFile(new URL(`../src/${path}.ts`, import.meta.url), 'utf8'), {
        compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext },
      }).outputText,
    ]),
  ),
)
const token = (expires = Date.now() / 1000 + 7200, id = 'user-id') =>
  `header.${Buffer.from(JSON.stringify({ sub: id, roles: ['USER'], exp: expires })).toString('base64url')}.signature`
async function harness({ stored, responses = [], storageBlocked = false } = {}) {
  const values = new Map(),
    events = {},
    requests = [],
    timers = new Map()
  let timerId = 0
  const key = 'time-contour:access-token'
  if (stored) values.set(key, stored)
  const context = vm.createContext({
    AbortSignal,
    Date,
    atob,
    URL,
    JSON,
    Promise,
    setTimeout: (callback, delay) => {
      timers.set(++timerId, { callback, delay })
      return timerId
    },
    clearTimeout: (id) => timers.delete(id),
    window: {
      addEventListener: (name, callback) => {
        events[name] = callback
      },
    },
    localStorage: {
      getItem: (key) => {
        if (storageBlocked) throw Error('blocked')
        return values.get(key) ?? null
      },
      setItem: (key, value) => {
        if (storageBlocked) throw Error('blocked')
        values.set(key, value)
      },
      removeItem: (key) => {
        if (!storageBlocked) values.delete(key)
      },
    },
    fetch: async (url, options) => {
      if (options.signal?.aborted) throw options.signal.reason
      requests.push({ url, options })
      const next = await (responses.shift() ?? {
        status: 200,
        body: { accessToken: token(), tokenType: 'Bearer' },
      })
      if (next instanceof Error) throw next
      return {
        status: next.status,
        ok: next.status >= 200 && next.status < 300,
        json: async () => next.body,
        text: async () => JSON.stringify(next.body) ?? '',
      }
    },
  })
  const modules = Object.fromEntries(
    Object.entries(sources).map(([name, text]) => [
      name,
      new vm.SourceTextModule(text, {
        context,
        initializeImportMeta(meta) {
          meta.env = { DEV: true }
        },
      }),
    ]),
  )
  const link = (path) => {
    if (path === '../api/http' || path === './http') return modules.http
    if (path === './token-storage') return modules.storage
    if (path === '../auth/session') return modules.auth
    if (path === '../api/user-profile-resource' || path === './user-profile-resource')
      return modules.profile
    if (path === './client') return modules.api
    throw Error(path)
  }
  await modules.users.link(link)
  await modules.users.evaluate()
  return {
    auth: modules.auth.namespace,
    api: modules.api.namespace,
    users: modules.users.namespace,
    profile: modules.profile.namespace,
    storage: modules.storage.namespace,
    requests,
    timers,
    events,
    values,
    key,
  }
}

test('login persists only one access token and sends credentials to backend 8080', async () => {
  const h = await harness()
  await h.auth.initAuth()
  await h.auth.login('user@example.test', 'correct-password')
  assert.equal(h.auth.getSession().status, 'authenticated')
  assert.equal(h.requests[0].url, 'http://localhost:8080/api/v1/auth/login')
  assert.equal(h.requests[0].options.method, 'POST')
  assert.deepEqual(JSON.parse(h.requests[0].options.body), {
    email: 'user@example.test',
    password: 'correct-password',
  })
  assert.equal(h.values.size, 1)
  assert.equal(h.values.get(h.key), await h.auth.getAccessToken())
  assert.equal(h.timers.size, 1)
})
test('registration sends no role and accepts the issued token', async () => {
  const h = await harness()
  await h.auth.initAuth()
  await h.auth.register({
    email: 'new@example.test',
    password: 'correct-password',
    firstName: 'Анна',
    lastName: 'Иванова',
  })
  assert.equal(h.requests[0].url, 'http://localhost:8080/api/v1/auth/register')
  assert.equal('roles' in JSON.parse(h.requests[0].options.body), false)
  assert.equal(h.auth.getSession().status, 'authenticated')
})
test('stored token is validated with the API once before restoring the session', async () => {
  const saved = token(),
    h = await harness({
      stored: saved,
      responses: [{ status: 200, body: { email: 'server@example.test' } }],
    })
  const init = h.auth.initAuth()
  assert.equal(h.auth.initAuth(), init)
  await init
  assert.equal(h.requests.length, 1)
  assert.equal(h.requests[0].url, 'http://localhost:8080/api/v1/users/me')
  assert.equal(h.requests[0].options.headers.Authorization, `Bearer ${saved}`)
  assert.equal(h.auth.getSession().status, 'authenticated')
})
test('expired or malformed tokens are removed without a network request', async () => {
  for (const stored of [token(Date.now() / 1000 - 1), 'bad.token', 'x.bm90LWpzb24.y']) {
    const h = await harness({ stored })
    await h.auth.initAuth()
    assert.equal(h.auth.getSession().status, 'guest')
    assert.equal(h.values.size, 0)
    assert.equal(h.requests.length, 0)
  }
})
test('revoked stored token cannot restore a session; network outage keeps the unexpired token', async () => {
  const h = await harness({ stored: token(), responses: [{ status: 401 }] })
  await h.auth.initAuth()
  assert.equal(h.auth.getSession().status, 'guest')
  assert.equal(h.values.size, 0)
  const offline = await harness({ stored: token(), responses: [new Error('offline')] })
  await offline.auth.initAuth()
  assert.equal(offline.auth.getSession().status, 'authenticated')
})
test('401 clears the token without retry or refresh; 403 preserves login', async () => {
  for (const status of [401, 403]) {
    const h = await harness({
      responses: [{ status: 200, body: { accessToken: token() } }, { status }],
    })
    await h.auth.login('user@example.test', 'correct-password')
    await assert.rejects(h.api.api('/api/v1/users/me'))
    assert.equal(h.requests.length, 2)
    assert.equal(h.auth.getSession().status, status === 401 ? 'guest' : 'authenticated')
  }
})
test('timer expiration and logout clear memory, persistent token and scheduled timers', async () => {
  const h = await harness()
  await h.auth.login('user@example.test', 'correct-password')
  const timer = [...h.timers.values()][0]
  assert.ok(timer.delay <= 7200000 && timer.delay > 7100000)
  timer.callback()
  assert.equal(h.auth.getSession().status, 'guest')
  assert.equal(h.values.size, 0)
  await h.auth.login('user@example.test', 'correct-password')
  await h.auth.logout()
  assert.equal(h.values.size, 0)
  assert.equal(h.timers.size, 0)
  await assert.rejects(h.auth.getAccessToken())
})
test('cross-tab logout and clear remove the local session; new login token is synchronized', async () => {
  const h = await harness()
  await h.auth.login('user@example.test', 'correct-password')
  h.values.clear()
  h.events.storage({ key: h.key })
  assert.equal(h.auth.getSession().status, 'guest')
  const next = token(undefined, 'second-user')
  h.values.set(h.key, next)
  h.events.storage({ key: h.key })
  assert.equal(await h.auth.getAccessToken(), next)
  h.values.clear()
  h.events.storage({ key: null })
  assert.equal(h.auth.getSession().status, 'guest')
})
test('a stale response cannot invalidate a newer token; replacement schedules one expiry timer', async () => {
  const h = await harness()
  await h.auth.login('user@example.test', 'correct-password')
  const old = await h.auth.getAccessToken()
  const fresh = token(undefined, 'new-user')
  h.auth.replaceAccessToken({ accessToken: fresh })
  h.auth.invalidateSession(old)
  assert.equal(await h.auth.getAccessToken(), fresh)
  assert.equal(h.timers.size, 1)
})
test('authenticated mutation uses Bearer and JSON; cancellation does not destroy the session', async () => {
  const h = await harness()
  await h.auth.login('user@example.test', 'correct-password')
  await h.api.apiRequest('/api/v1/users/me', {
    method: 'PATCH',
    body: { firstName: 'Анна', lastName: 'Иванова' },
  })
  assert.equal(h.requests[1].options.method, 'PATCH')
  assert.match(h.requests[1].options.headers.Authorization, /^Bearer /)
  const controller = new AbortController()
  controller.abort()
  await assert.rejects(h.api.api('/api/v1/users/me', controller.signal), { name: 'AbortError' })
  assert.equal(h.auth.getSession().status, 'authenticated')
})
test('failed login exposes backend error; disabled storage supports an in-memory session', async () => {
  const h = await harness({
    responses: [{ status: 401, body: { detail: 'Неверная почта или пароль.' } }],
  })
  await h.auth.initAuth()
  await assert.rejects(h.auth.login('bad@example.test', 'bad'), /Неверная почта/)
  assert.equal(h.auth.getSession().status, 'guest')
  const memory = await harness({ storageBlocked: true })
  await memory.auth.login('user@example.test', 'correct-password')
  assert.ok(await memory.auth.getAccessToken())
  assert.equal(memory.values.size, 0)
})

test('logout during pending restoration cannot restore the old session', async () => {
  let finish
  const deferred = new Promise((resolve) => {
    finish = resolve
  })
  const h = await harness({ stored: token(), responses: [deferred] })
  const restoring = h.auth.initAuth()
  await h.auth.logout()
  finish({ status: 200, body: {} })
  await restoring
  assert.equal(h.auth.getSession().status, 'guest')
  assert.equal(h.values.size, 0)
})

test('session restoration and concurrent layout loads share one profile request', async () => {
  const h = await harness({ stored: token(), responses: [{ status: 200, body: { id: 'one' } }] })
  await h.auth.initAuth()
  const [first, second] = await Promise.all([h.users.getCurrentUser(), h.users.getCurrentUser()])
  assert.equal(first.id, 'one')
  assert.equal(first, second)
  assert.equal(h.requests.length, 1)
  h.profile.clearUserProfile()
  await h.users.getCurrentUser()
  assert.equal(h.requests.length, 2)
})

test('profile failures can retry and logout discards cached profile', async () => {
  const h = await harness({
    responses: [
      { status: 200, body: { accessToken: token() } },
      { status: 503 },
      { status: 200, body: { id: 'retry' } },
    ],
  })
  await h.auth.login('user@example.test', 'password')
  await assert.rejects(h.users.getCurrentUser())
  assert.equal((await h.users.getCurrentUser()).id, 'retry')
  await h.auth.logout()
  await h.auth.login('user@example.test', 'password')
  await h.users.getCurrentUser()
  assert.equal(h.requests.length, 5)
})

test('created memberships can have no response body while created works return JSON', async () => {
  const h = await harness({
    responses: [
      { status: 200, body: { accessToken: token() } },
      { status: 201 },
      { status: 201, body: { id: 'work' } },
    ],
  })
  await h.auth.login('user@example.test', 'correct-password')
  const options = { method: 'POST' }
  assert.equal(await h.api.apiRequest('/api/v1/projects/p/members', options), undefined)
  assert.equal((await h.api.apiRequest('/api/v1/projects/p/works', options)).id, 'work')
})
