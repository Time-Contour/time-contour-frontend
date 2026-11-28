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
    ].map(async ([name, path]) => {
      const source = await readFile(new URL(`../src/${path}.ts`, import.meta.url), 'utf8')
      return [
        name,
        ts.transpileModule(source, {
          compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext },
        }).outputText,
      ]
    }),
  ),
)

async function harness({ initError, refreshError, responses = [], apiBaseUrl = '' } = {}) {
  const requests = [],
    refreshes = []
  let initCalls = 0
  const keycloak = {
    authenticated: false,
    token: undefined,
    idTokenParsed: undefined,
    realmAccess: { roles: ['USER'] },
    async init() {
      initCalls++
      if (initError) throw initError
      this.authenticated = true
      this.token = 'initial-token'
      this.idTokenParsed = { sub: 'test-user', email: 'user@example.test' }
      this.onAuthSuccess?.()
      return true
    },
    async updateToken(minValidity) {
      refreshes.push(minValidity)
      if (refreshError) throw refreshError
      this.token = `token-${refreshes.length}`
      this.onAuthRefreshSuccess?.()
      return true
    },
    async clearToken() {
      // Clearing is asynchronous in the installed adapter.
      await Promise.resolve()
      this.authenticated = false
      this.token = undefined
      this.idTokenParsed = undefined
      this.onAuthLogout?.()
    },
  }
  const context = vm.createContext({
    URL,
    location: new URL('http://localhost:5173/login'),
    fetch: async (url, options) => {
      requests.push({ url, options })
      if (options.signal?.aborted) throw options.signal.reason
      const status = responses.shift() ?? 200
      return { ok: status === 200, status, json: async () => ({ email: 'user@example.test' }) }
    },
  })
  const adapter = new vm.SyntheticModule(
    ['keycloak'],
    function () {
      this.setExport('keycloak', keycloak)
    },
    { context },
  )
  const auth = new vm.SourceTextModule(sources.auth, { context })
  await auth.link((specifier) => {
    assert.equal(specifier, './keycloak')
    return adapter
  })
  await auth.evaluate()
  const api = new vm.SourceTextModule(sources.api, {
    context,
    initializeImportMeta(meta) {
      meta.env = { VITE_API_URL: apiBaseUrl }
    },
  })
  await api.link((specifier) => {
    assert.equal(specifier, '../auth/session')
    return auth
  })
  await api.evaluate()
  return {
    auth: auth.namespace,
    api: api.namespace.api,
    keycloak,
    requests,
    refreshes,
    get initCalls() {
      return initCalls
    },
  }
}

test('concurrent initialization shares one adapter init and publishes identity with access-token roles', async () => {
  const h = await harness()
  const first = h.auth.initAuth()
  assert.equal(h.auth.initAuth(), first)
  await first
  assert.equal(h.initCalls, 1)
  assert.equal(h.auth.getSession().status, 'authenticated')
  assert.equal(h.auth.getSession().user.email, 'user@example.test')
  assert.equal(h.auth.getSession().user.realm_access.roles[0], 'USER')
})

test('initialization failure leaves loading state and exposes a recoverable error', async () => {
  const h = await harness({ initError: new Error('unavailable') })
  await h.auth.initAuth()
  assert.equal(h.auth.getSession().status, 'guest')
  assert.ok(h.auth.getSession().error)
})

test('SDK refresh events update identity; SSO logout removes identity from the UI', async () => {
  const h = await harness()
  await h.auth.initAuth()
  h.keycloak.idTokenParsed = { sub: 'test-user', email: 'updated@example.test' }
  h.keycloak.onAuthRefreshSuccess()
  assert.equal(h.auth.getSession().user.email, 'updated@example.test')
  await h.keycloak.clearToken()
  assert.equal(h.auth.getSession().status, 'guest')
  assert.equal(h.auth.getSession().user, null)
})

test('API refreshes before sending a token, retries 401 once with forced refresh, then stops', async () => {
  const h = await harness({ responses: [401, 401] })
  await h.auth.initAuth()
  await assert.rejects(h.api('/api/v1/users/me'))
  assert.deepEqual(h.refreshes, [30, -1])
  assert.equal(h.requests.length, 2)
  assert.equal(h.requests[0].options.headers.Authorization, 'Bearer token-1')
  assert.equal(h.requests[1].options.headers.Authorization, 'Bearer token-2')
})

test('HTTP 403 does not trigger a refresh retry', async () => {
  const h = await harness({ responses: [403] })
  await h.auth.initAuth()
  await assert.rejects(h.api('/api/v1/users/me'), /USER/)
  assert.equal(h.requests.length, 1)
  assert.deepEqual(h.refreshes, [30])
})

test('failed refresh clears tokens before rejecting and prevents the backend request', async () => {
  const h = await harness({ refreshError: new Error('expired refresh token') })
  await h.auth.initAuth()
  await assert.rejects(h.api('/api/v1/users/me'), /Сессия завершена/)
  assert.equal(h.requests.length, 0)
  assert.equal(h.keycloak.token, undefined)
  assert.equal(h.auth.getSession().status, 'guest')
  assert.ok(h.auth.getSession().error)
})

test('API refuses requests without a session or outside the API prefix', async () => {
  const h = await harness()
  await assert.rejects(h.api('/api/v1/users/me'), /Войдите/)
  await assert.rejects(h.api('https://example.test/'), /Некорректный адрес/)
  assert.equal(h.requests.length, 0)
})

test('request cancellation reaches fetch without triggering a retry', async () => {
  const h = await harness()
  await h.auth.initAuth()
  const controller = new AbortController()
  controller.abort()
  await assert.rejects(h.api('/api/v1/users/me', controller.signal), { name: 'AbortError' })
  assert.equal(h.requests.length, 1)
  assert.equal(h.requests[0].options.signal, controller.signal)
})

test('a configured API origin targets the backend directly', async () => {
  const h = await harness({ apiBaseUrl: 'http://localhost:8080' })
  await h.auth.initAuth()
  await h.api('/api/v1/users/me')
  assert.equal(h.requests[0].url, 'http://localhost:8080/api/v1/users/me')
})

test('default API requests go to port 8080 without a Vite proxy', async () => {
  const h = await harness()
  await h.auth.initAuth()
  await h.api('/api/v1/users/me')
  assert.equal(h.requests[0].url, 'http://localhost:8080/api/v1/users/me')
})

test('token expiry event refreshes the session without a component timer', async () => {
  const h = await harness()
  await h.auth.initAuth()
  h.keycloak.onTokenExpired()
  await new Promise((resolve) => setImmediate(resolve))
  assert.deepEqual(h.refreshes, [30])
  assert.equal(h.keycloak.token, 'token-1')
  assert.equal(h.auth.getSession().status, 'authenticated')
})
