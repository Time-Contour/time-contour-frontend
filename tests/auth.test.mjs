import { test } from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'

const sources = Object.fromEntries(
  await Promise.all(
    [
      ['auth', 'auth/session'],
      ['api', 'api/client'],
      ['storage', 'auth/token-storage'],
      ['display', 'api/profile-display'],
    ].map(async ([name, path]) => [
      name,
      ts.transpileModule(await readFile(new URL(`../src/${path}.ts`, import.meta.url), 'utf8'), {
        compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext },
      }).outputText,
    ]),
  ),
)

async function harness({
  initError,
  refreshError,
  responses = [],
  apiBaseUrl = '',
  stored,
  blockedStorage = false,
} = {}) {
  const requests = [],
    refreshes = [],
    events = {},
    values = new Map()
  let initCalls = 0,
    initOptions
  const storageKey = 'time-contour:tokens:time-contour:time-contour-frontend'
  if (stored !== undefined) values.set(storageKey, stored)
  const keycloak = {
    authenticated: false,
    token: undefined,
    refreshToken: undefined,
    async init(options) {
      initCalls++
      initOptions = options
      if (initError) throw initError
      this.authenticated = true
      this.token = 'initial-token'
      this.refreshToken = 'initial-refresh'
      this.onAuthSuccess?.()
      return true
    },
    async updateToken(validity) {
      refreshes.push(validity)
      if (refreshError) throw refreshError
      this.token = `token-${refreshes.length}`
      this.refreshToken = `refresh-${refreshes.length}`
      this.onAuthRefreshSuccess?.()
      return true
    },
    async clearToken() {
      await Promise.resolve()
      this.authenticated = false
      this.token = undefined
      this.refreshToken = undefined
      this.onAuthLogout?.()
    },
    async logout() {
      await this.clearToken()
    },
  }
  // Application reads of Keycloak identity or userinfo must fail, even when authentication succeeds.
  for (const name of [
    'idTokenParsed',
    'tokenParsed',
    'realmAccess',
    'loadUserProfile',
    'loadUserInfo',
  ]) {
    Object.defineProperty(keycloak, name, {
      get() {
        throw new Error(`Forbidden Keycloak data read: ${name}`)
      },
    })
  }
  const context = vm.createContext({
    URL,
    location: new URL('http://localhost:5173/login'),
    window: {
      addEventListener: (name, callback) => {
        events[name] = callback
      },
    },
    localStorage: {
      getItem: (key) => {
        if (blockedStorage) throw new Error('blocked')
        return values.get(key) ?? null
      },
      setItem: (key, value) => {
        if (blockedStorage) throw new Error('blocked')
        values.set(key, value)
      },
      removeItem: (key) => {
        if (blockedStorage) throw new Error('blocked')
        values.delete(key)
      },
    },
    fetch: async (url, options) => {
      requests.push({ url, options })
      if (options.signal?.aborted) throw options.signal.reason
      const status = responses.shift() ?? 200
      return { ok: status === 200, status, json: async () => ({ email: 'backend@example.test' }) }
    },
  })
  const adapter = new vm.SyntheticModule(
    ['keycloak'],
    function () {
      this.setExport('keycloak', keycloak)
    },
    { context },
  )
  const modules = Object.fromEntries(
    Object.entries(sources).map(([name, source]) => [
      name,
      new vm.SourceTextModule(source, {
        context,
        initializeImportMeta(meta) {
          meta.env = { VITE_API_URL: apiBaseUrl }
        },
      }),
    ]),
  )
  const link = (specifier) => {
    if (specifier === './keycloak') return adapter
    if (specifier === './token-storage') return modules.storage
    if (specifier === '../auth/session') return modules.auth
    throw new Error(`Unexpected import ${specifier}`)
  }
  await modules.api.link(link)
  await modules.api.evaluate()
  await modules.display.link(link)
  await modules.display.evaluate()
  return {
    auth: modules.auth.namespace,
    api: modules.api.namespace.api,
    display: modules.display.namespace,
    keycloak,
    requests,
    refreshes,
    events,
    storageKey,
    get initCalls() {
      return initCalls
    },
    get initOptions() {
      return initOptions
    },
    get storedTokens() {
      return JSON.parse(values.get(storageKey) || 'null')
    },
  }
}

test('single initialization authenticates without reading Keycloak identity and persists both tokens', async () => {
  const h = await harness(),
    promise = h.auth.initAuth()
  assert.equal(h.auth.initAuth(), promise)
  await promise
  assert.equal(h.initCalls, 1)
  assert.equal(h.auth.getSession().status, 'authenticated')
  assert.equal('user' in h.auth.getSession(), false)
  assert.equal(h.initOptions.checkLoginIframe, false)
  assert.equal(h.initOptions.pkceMethod, 'S256')
  assert.equal('onLoad' in h.initOptions, false)
  assert.equal(h.storedTokens.token, 'initial-token')
  assert.equal(h.storedTokens.refreshToken, 'initial-refresh')
})
test('SDK restores persisted tokens, rotates them on refresh and removes them on logout', async () => {
  const stored = JSON.stringify({
    version: 1,
    server: 'http://localhost:8081',
    token: 'saved',
    refreshToken: 'saved-refresh',
  })
  const h = await harness({ stored })
  await h.auth.initAuth()
  assert.equal(h.initOptions.token, 'saved')
  assert.equal(h.initOptions.refreshToken, 'saved-refresh')
  await h.auth.getAccessToken()
  assert.equal(h.storedTokens.token, 'token-1')
  assert.equal(h.storedTokens.refreshToken, 'refresh-1')
  await h.auth.logout()
  assert.equal(h.storedTokens, null)
})
test('corrupt sessions are discarded; unavailable storage permits authentication in memory', async () => {
  for (const stored of [
    '{broken',
    'null',
    JSON.stringify({ version: 1, server: 'https://other.test', token: 'x', refreshToken: 'y' }),
  ]) {
    const h = await harness({ stored })
    await h.auth.initAuth()
    assert.equal(h.initOptions.token, undefined)
  }
  const h = await harness({ blockedStorage: true })
  await h.auth.initAuth()
  assert.equal(await h.auth.getAccessToken(), 'token-1')
})
test('failed initialization clears tokens and exposes a recoverable error', async () => {
  const h = await harness({ initError: new Error('offline'), stored: '{broken' })
  await h.auth.initAuth()
  assert.equal(h.storedTokens, null)
  assert.equal(h.keycloak.token, undefined)
  assert.equal(h.auth.getSession().status, 'guest')
  assert.ok(h.auth.getSession().error)
})
test('401 forces one refresh retry and stops after the second rejection', async () => {
  const h = await harness({ responses: [401, 401] })
  await h.auth.initAuth()
  await assert.rejects(h.api('/api/v1/users/me'))
  assert.deepEqual(h.refreshes, [30, -1])
  assert.equal(h.requests.length, 2)
  assert.equal(h.requests[0].options.headers.Authorization, 'Bearer token-1')
  assert.equal(h.requests[1].options.headers.Authorization, 'Bearer token-2')
})
test('403 never repeats the backend request', async () => {
  const h = await harness({ responses: [403] })
  await h.auth.initAuth()
  await assert.rejects(h.api('/api/v1/users/me'))
  assert.equal(h.requests.length, 1)
  assert.deepEqual(h.refreshes, [30])
})
test('failed refresh clears memory and localStorage before rejecting without a backend call', async () => {
  const h = await harness({ refreshError: new Error('expired') })
  await h.auth.initAuth()
  await assert.rejects(h.api('/api/v1/users/me'), /Сессия завершена/)
  assert.equal(h.requests.length, 0)
  assert.equal(h.keycloak.token, undefined)
  assert.equal(h.storedTokens, null)
  assert.equal(h.auth.getSession().status, 'guest')
})
test('API refuses guests and foreign paths; AbortSignal cancels without retry', async () => {
  const h = await harness()
  await assert.rejects(h.api('/api/v1/users/me'))
  await assert.rejects(h.api('https://other.test/'))
  assert.equal(h.requests.length, 0)
  await h.auth.initAuth()
  const controller = new AbortController()
  controller.abort()
  await assert.rejects(h.api('/api/v1/users/me', controller.signal), { name: 'AbortError' })
  assert.equal(h.requests.length, 1)
})
test('default and configured origins target backend 8080 and return its profile', async () => {
  for (const apiBaseUrl of ['', 'http://localhost:8080/']) {
    const h = await harness({ apiBaseUrl })
    await h.auth.initAuth()
    const data = await h.api('/api/v1/users/me')
    assert.equal(h.requests[0].url, 'http://localhost:8080/api/v1/users/me')
    assert.equal(data.email, 'backend@example.test')
  }
})
test('expiry refreshes without polling; logout in another tab clears the session', async () => {
  const h = await harness()
  await h.auth.initAuth()
  h.keycloak.onTokenExpired()
  await new Promise((resolve) => setImmediate(resolve))
  assert.deepEqual(h.refreshes, [30])
  assert.equal(h.storedTokens.refreshToken, 'refresh-1')
  h.events.storage({ key: h.storageKey, newValue: null })
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(h.auth.getSession().status, 'guest')
  assert.equal(h.storedTokens, null)
})
test('display names and initials use backend fields and explicit empty states', async () => {
  const { display } = await harness()
  assert.equal(display.profileName({ firstName: 'Анна', lastName: 'Иванова' }), 'Анна Иванова')
  assert.equal(display.profileInitials({ firstName: 'Анна', lastName: 'Иванова' }), 'АИ')
  assert.equal(display.profileName(null), 'Профиль пользователя')
  assert.equal(display.profileInitials({ firstName: null, lastName: null }), '—')
})

test('session card reads only permitted session time and uses explicit device fallbacks', async () => {
  const source = ts.transpileModule(
    await readFile(new URL('../src/auth/session-details.ts', import.meta.url), 'utf8'),
    {
      compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext },
    },
  ).outputText
  const claims = new Proxy(
    { auth_time: 1700000000 },
    {
      get(target, name) {
        assert.equal(name, 'auth_time', 'session display must not read personal claims')
        return target[name]
      },
    },
  )
  const adapterValue = { authenticated: true, tokenParsed: claims }
  const context = vm.createContext({})
  const adapter = new vm.SyntheticModule(
    ['keycloak'],
    function () {
      this.setExport('keycloak', adapterValue)
    },
    { context },
  )
  const module = new vm.SourceTextModule(source, { context })
  await module.link(() => adapter)
  await module.evaluate()
  assert.equal(module.namespace.currentSessionDetails().authenticatedAt, '2023-11-14T22:13:20.000Z')
  adapterValue.tokenParsed = {}
  assert.equal(module.namespace.currentSessionDetails().authenticatedAt, null)
  adapterValue.tokenParsed = { auth_time: Infinity }
  assert.equal(module.namespace.currentSessionDetails().authenticatedAt, null)
  assert.equal(module.namespace.currentDevice('Mozilla Windows Chrome/130.0'), 'Chrome · Windows')
  assert.equal(
    module.namespace.currentDevice('Mozilla Windows Chrome/130.0 Edg/130.0'),
    'Edge · Windows',
  )
  assert.equal(module.namespace.currentDevice('unknown'), 'Браузер')
})
