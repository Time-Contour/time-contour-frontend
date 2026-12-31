// Run against the built site with Playwright and Chrome. No server, credentials or paid AI required.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const { tmpdir } = require('node:os')
const origin = 'http://localhost:5173'
const dept = {
  id: 'd',
  code: 'CONSTRUCTION',
  name: 'Строительное производство',
  kind: 'CONSTRUCTION',
}
const members = ['PROJECT_MANAGER', 'FOREMAN', 'BRIGADIER', 'WORKER'].map((role, i) => ({
  id: 'm' + i,
  userId: 'u' + i,
  email: 'member-' + i + '-project@example.org',
  departmentId: i ? 'd' : null,
  supervisorMemberId: i ? 'm' + (i - 1) : null,
  name: [
    'Алексей Орлов',
    'Дмитрий Соколов',
    'Павел Кузнецов',
    'Александр-Константин Константинопольский-Рождественский',
  ][i],
  role,
  editable: true,
}))
const task = {
  id: 'w',
  code: 'W-002',
  title: 'Укладка плитки в коридоре',
  departmentId: 'd',
  assigneeMemberId: 'm3',
  status: 'PLANNED',
  plannedEnd: '2027-01-05',
  createdAt: '2026-12-30T22:15:00Z',
  actions: ['comment'],
  aiStatus: 'ANALYZED',
}
const risk = {
  id: 'r',
  severity: 'HIGH',
  current: true,
  title: 'Возможная задержка поставки плитки',
  description: 'Срок начала укладки может измениться.',
  status: 'OPEN',
  createdAt: '2026-12-29T10:00:00Z',
  relatedTasks: { causeTaskIds: ['s'], affectedTaskIds: ['w'] },
  evidence: ['Поставщик перенёс отгрузку'],
  potentialConsequences: 'Смещение срока укладки',
  recommendations: [{ title: 'Проверить срок', responsibleRole: 'FOREMAN' }],
}
async function check(browser, width) {
  const p = await browser.newPage({
    viewport: { width, height: width === 320 ? 568 : 820 },
    hasTouch: width < 1024,
    reducedMotion: width === 1440 ? 'no-preference' : 'reduce',
  })
  p.setDefaultTimeout(5000)
  const errors = []
  p.on('pageerror', (err) => errors.push(err.message))
  const token =
    'fake.' +
    Buffer.from(
      JSON.stringify({ sub: 'u0', roles: ['USER'], exp: Date.now() / 1000 + 3600 }),
    ).toString('base64url') +
    '.test'
  await p.addInitScript(
    ({ token, width }) => {
      localStorage.setItem('time-contour:access-token', token)
      if (width === 390) localStorage.setItem('time-contour:theme', 'light')
    },
    { token, width },
  )
  let forecast = true,
    worker = false,
    attempts = 0,
    comment = '',
    reports = []
  let notificationPageFailed = false
  let unread = 5
  let chatRequests = 0
  let savedRisk = { ...risk, id: 'r2', version: 0 }
  const notices = Array.from({ length: 5 }, (_, i) => ({
    id: 'notice-' + i,
    message: 'Уведомление ' + (i + 1),
    createdAt: '2026-12-30T12:00:00Z',
    kind: 'info',
    read: false,
  }))
  await p.route('**/*', async (r) => {
    const req = r.request(),
      url = new URL(req.url()),
      a = url.pathname,
      key = a.split('/').pop()
    if (a.startsWith('/api/')) {
      const me = members[worker ? 3 : 0]
      const data = {
        me: {
          id: me.userId,
          firstName: 'Иван',
          lastName: 'Тест',
          email: 'test@example.com',
          roleNames: ['USER'],
        },
        projects: {
          items: [
            {
              id: 'p',
              code: 'ZHK',
              name: 'ЖК Северный',
              role: me.role,
              memberId: me.id,
              timezone: 'Europe/Moscow',
              planStartDate: '2026-12-01',
              planEndDate: '2027-05-01',
            },
            {
              id: 'p2',
              code: 'SECOND',
              name: 'Второй проект',
              role: 'WORKER',
              memberId: 'm3',
              timezone: 'UTC',
            },
          ],
          total: 2,
        },
        notifications: { items: [], total: 0, unread: 0 },
        comments: { items: [], total: 0 },
        organization: {
          members,
          departments: [dept],
          roles: worker ? [] : ['BRIGADIER', 'WORKER'],
          manageDepartments: !worker,
          memberId: me.id,
          pageSize: 20,
        },
        candidates: {
          items: [
            {
              person: { name: 'Новый сотрудник', id: 'u4', email: 'new@example.org' },
              assigned: false,
            },
          ],
          total: 1,
        },
        supervisors: ['m2'],
        tasks: {
          items: [
            task,
            {
              ...task,
              id: 's',
              code: 'D-80705c0c-1731-4ed5-8c16-ca73d309f4e3',
              status: 'BLOCKED',
              title: 'Подтвердить готовность основания',
              assigneeMemberId: 'm2',
            },
            {
              ...task,
              id: 'o',
              code: 'W-003',
              status: 'IN_PROGRESS',
              title: 'Подготовить помещение',
              assigneeMemberId: null,
            },
            {
              ...task,
              id: 'p',
              code: 'W-004',
              status: 'ACCEPTED',
              title: 'Проверить поставку',
              assigneeMemberId: 'm1',
            },
          ],
          total: 4,
          creatable: worker ? [] : ['d'],
        },
        preview: forecast ? [risk] : [],
        w: {
          task: worker ? task : { ...task, actions: ['assign'] },
          assignees: ['m1'],
          related: worker ? [] : [{ ...task, id: 's', title: 'Поставка', code: 'S-001' }],
        },
        risks: {
          items: [risk],
          total: 1,
          links: [
            { id: 'w', code: 'W-002', title: task.title, readable: true },
            { id: 's', code: 'S-001', title: 'Закупить плитку', readable: false },
          ],
          analysis: {
            blocked: 1,
            overdue: 0,
            analyzedAt: risk.createdAt,
            states: { ANALYZED: 3 },
          },
          manage: !worker,
          provider: 'LOCAL_MOCK',
        },
      }
      if (a.endsWith('/assistant/usage'))
        return r.fulfill({
          json: {
            limit: 50,
            remaining: 49,
            resetsAt: new Date(Date.now() + 3600000).toISOString(),
            riskUsesModel: false,
            contextMaxCharacters: 4000,
            maxMessageCharacters: 4000,
            maxMessages: 20,
          },
        })
      if (a.endsWith('/risks') && url.searchParams.get('severity') === 'HIGH') {
        const secondPage = url.searchParams.get('page') === '1'
        return r.fulfill({
          json: {
            ...data.risks,
            total: 2,
            items: secondPage ? [savedRisk] : [{ ...risk, version: 0 }],
          },
        })
      }
      if (a.endsWith('/risks/r2') && req.method() === 'PATCH') {
        const body = req.postDataJSON()
        assert.deepEqual(body, { version: 0, status: 'ACKNOWLEDGED' })
        savedRisk = { ...savedRisk, status: body.status, version: 1 }
        return r.fulfill({ status: 204 })
      }
      if (a.endsWith('/assistant/chat')) chatRequests++
      if (a.endsWith('/assistant/chat'))
        return r.fulfill({
          contentType: 'text/event-stream',
          body: 'event:token\ndata: {"text":"Готово"}\n\nevent:done\ndata: {"text":"ok"}\n\n',
        })
      if (key === 'notifications') {
        const page = Number(url.searchParams.get('page') || 0)
        if (page === 1 && !notificationPageFailed) {
          notificationPageFailed = true
          return r.fulfill({ status: 503, json: { detail: 'Unavailable' } })
        }
        return r.fulfill({
          json: { items: notices.slice(page * 2, page * 2 + 2), total: notices.length, unread },
        })
      }
      if (a.endsWith('/notifications/read')) {
        const { ids } = req.postDataJSON()
        for (const item of notices) {
          if (ids.includes(item.id) && !item.read) {
            item.read = true
            unread--
          }
        }
        return r.fulfill({ json: { unread } })
      }
      if (key === 'read' && a.includes('/notifications/')) {
        const item = notices.find((notice) => a.includes('/' + notice.id + '/'))
        if (item && !item.read) {
          item.read = true
          unread--
        }
        return r.fulfill({ status: 204 })
      }
      if (a.endsWith('/tasks/summary')) {
        return r.fulfill({
          json: {
            total: 13,
            statuses: { COMPLETED: 4, IN_PROGRESS: 4, IN_REVIEW: 1, OPEN: 3, BLOCKED: 1 },
          },
        })
      }
      if (a.endsWith('/risks/summary')) {
        return r.fulfill({
          json: {
            severities: { CRITICAL: 1, HIGH: 2, MEDIUM: 3, LOW: 1 },
            total: 7,
            analysis: { blocked: 1, overdue: 2, analyzedAt: null, states: { ANALYZED: 13 } },
          },
        })
      }
      if (a.endsWith('/p2/tasks'))
        return r.fulfill({ json: { items: [], creatable: [], total: 0 } })
      if (req.method() !== 'GET') {
        if (key === 'reports') {
          const body = req.postDataJSON()
          assert.equal(body.taskIds.length, 2)
          reports = [
            {
              id: 'report-1',
              authorMemberId: me.id,
              authorName: me.name,
              reportDate: body.reportDate,
              description: body.description,
              aiStatus: 'PENDING',
              version: 0,
              editable: true,
            },
          ]
          return r.fulfill({ status: 201, json: 'report-1' })
        }
        if (key === 'report-1') {
          const body = req.postDataJSON()
          reports[0] = { ...reports[0], description: body.description, version: 1 }
          return r.fulfill({ status: 204 })
        }
        if (key === 'members') {
          assert.deepEqual(req.postDataJSON(), {
            userId: 'u4',
            departmentId: 'd',
            supervisorMemberId: 'm2',
            role: 'WORKER',
          })
          if (++attempts === 1)
            return r.fulfill({ status: 409, json: { detail: 'Повторное назначение' } })
        } else if (key === 'assignee') {
          assert.equal(req.postDataJSON().assigneeMemberId, 'm1')
        } else if (key === 'comments') comment = req.postDataJSON().text
        else errors.push(a)
        return r.fulfill({ status: 201, json: 'new-id' })
      }
      if (key === 'reports') {
        const second = url.searchParams.get('page') === '1'
        const items = second
          ? [{ ...reports[0], id: 'other', authorName: 'Отчёт рабочего', editable: false }]
          : reports
        return r.fulfill({ json: { items, total: reports.length ? 2 : 0 } })
      }
      if (key === 'report-1')
        return r.fulfill({
          json: {
            report: reports[0],
            tasks: [task, data.tasks.items[1]].map((item) => ({ ...item, readable: true })),
          },
        })
      if (key === 'candidates') {
        const people = [
          {
            person: { id: 'u0', name: members[0].name, email: 'manager@example.org' },
            assigned: true,
          },
          {
            person: {
              id: 'u3',
              name: members[3].name,
              email: 'very-long-worker-address-for-mobile@example.org',
            },
            assigned: true,
          },
          {
            person: { id: 'u4', name: 'Новый сотрудник', email: 'new@example.org' },
            assigned: false,
          },
          {
            person: { id: 'u5', name: 'Ещё сотрудник', email: 'next@example.org' },
            assigned: false,
          },
        ]
        const query = url.searchParams.get('q')?.toLowerCase() || ''
        const filtered = people.filter(({ person }) =>
          (person.name + person.email).toLowerCase().includes(query),
        )
        const page = Number(url.searchParams.get('page') || 0)
        if (page > 0) await new Promise((resolve) => setTimeout(resolve, 180))
        return r.fulfill({
          json: { items: filtered.slice(page * 3, (page + 1) * 3), total: filtered.length },
        })
      }
      if (key === 'tasks' && url.searchParams.has('page') && width === 360 && !worker) {
        const page = Number(url.searchParams.get('page'))
        if (url.searchParams.get('q'))
          return r.fulfill({ json: { ...data.tasks, items: [task], total: 1 } })
        return r.fulfill({
          json: {
            ...data.tasks,
            total: 5,
            items:
              page === 0
                ? data.tasks.items
                : [{ ...task, id: 'next', code: 'W-005', title: 'Следующая страница' }],
          },
        })
      }
      if (key === 'p' || key === 'p2')
        return r.fulfill({ json: data.projects.items.find((project) => project.id === key) })
      return r.fulfill({ json: data[key] ?? [] })
    }
    if (req.resourceType() === 'document') return r.fulfill({ path: 'dist/index.html' })
    if (a.startsWith('/assets/') || a === '/favicon.svg') return r.fulfill({ path: 'dist' + a })
    return r.abort()
  })
  async function size(tag) {
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    assert.equal(overflow, 0, tag + ' overflow ' + width)
    const candidateLayout = await p.evaluate(() => {
      const result = document.querySelector('.candidate-results')
      if (!result) return true
      const rows = [...result.querySelectorAll('.candidate-row')]
      return (
        result.scrollWidth <= result.clientWidth + 1 &&
        rows.every((row, i) => {
          const bounds = row.getBoundingClientRect()
          const previous = rows[i - 1]?.getBoundingClientRect()
          return (
            row.scrollHeight <= row.clientHeight + 1 &&
            (!previous || bounds.top >= previous.bottom - 1)
          )
        })
      )
    })
    assert.equal(candidateLayout, true, tag + ' candidate content overlap ' + width)
    if (process.env.TC_SCREENSHOTS)
      await p.screenshot({
        path: path.join(tmpdir(), width + tag + '.png'),
        animations: 'disabled',
      })
  }
  await p.goto(origin + '/assistant')
  const meter = p.locator('.assistant-context meter')
  await meter.waitFor({ state: 'attached' })
  assert.equal(await meter.getAttribute('value'), '0')
  await p.getByRole('textbox', { name: 'Ваш вопрос' }).fill('а'.repeat(2000))
  assert.equal(await p.locator('.assistant-context-value').innerText(), '50%')
  await size('contextHalf')
  await p.getByRole('button', { name: 'Отправить' }).click()
  await p.getByText('Готово', { exact: false }).waitFor()
  await p.getByRole('textbox', { name: 'Ваш вопрос' }).fill('б'.repeat(2500))
  await p.getByRole('button', { name: 'Отправить' }).click()
  await p.getByText('Готово', { exact: false }).waitFor()
  assert.equal(await p.locator('.assistant-exchange').count(), 1)
  await p.getByRole('button', { name: 'Новый чат' }).click()
  assert.equal(await meter.getAttribute('value'), '0')
  await p.getByRole('button', { name: /^Уведомления/ }).click()
  const notificationPanel = p.getByRole('dialog', { name: 'Уведомления' })
  await notificationPanel.getByText('Уведомление 1', { exact: true }).waitFor()
  assert.equal(await notificationPanel.locator('.notification-item').count(), 2)
  await notificationPanel.getByRole('button', { name: 'Показать ещё' }).click()
  await notificationPanel.getByRole('button', { name: 'Повторить' }).click()
  await notificationPanel.getByText('Уведомление 4', { exact: true }).waitFor()
  assert.equal(await notificationPanel.locator('.notification-item').count(), 4)
  await notificationPanel.getByRole('button', { name: 'Показать ещё' }).click()
  await notificationPanel.getByText('Уведомление 5', { exact: true }).waitFor()
  assert.equal(await notificationPanel.locator('.notification-item').count(), 5)
  assert.equal(await notificationPanel.getByRole('button', { name: 'Показать ещё' }).count(), 0)
  await notificationPanel.locator('.notification-item').last().scrollIntoViewIfNeeded()
  await notificationPanel.getByText('Новых уведомлений нет', { exact: true }).waitFor()
  await size('notificationPages')
  await notificationPanel.getByRole('button', { name: 'Закрыть уведомления' }).click()
  await p.goto(origin + '/organization')
  const button = p.getByRole('button', { name: 'Добавить участника' })
  await button.waitFor()
  await p.getByText('member-1-project@example.org').waitFor()
  await p.getByRole('button', { name: 'Свернуть всё' }).click()
  assert.equal(await p.locator('.tc-team-group[open]').count(), 0)
  await p.getByRole('button', { name: 'Раскрыть всё' }).click()
  await p.getByText('member-1-project@example.org').waitFor()
  await p.getByText('member-2-project@example.org').scrollIntoViewIfNeeded()
  await size('tree')
  if (width === 360) {
    await p.evaluate(() => (document.documentElement.style.fontSize = '125%'))
    await size('scaled')
    await p.evaluate(() => (document.documentElement.style.fontSize = ''))
  }
  await button.click()
  const d = p.getByRole('dialog')
  await d.getByText('Новый сотрудник').waitFor()
  assert.equal(await d.getByText('В проекте', { exact: true }).count(), 2)
  assert.equal(await d.getByRole('button', { name: /Алексей Орлов/ }).isDisabled(), true)
  assert.equal(await d.locator('.candidate-row').count(), 3)
  await size('candidatePicker')
  await d.getByRole('button', { name: 'Показать ещё', exact: true }).click()
  await d.getByRole('button', { name: 'Загрузка…', exact: true }).waitFor()
  await d.getByText('Ещё сотрудник').waitFor()
  await p.waitForFunction(() => {
    const list = document.querySelector('.candidate-results')
    const last = list?.lastElementChild
    return !!last && last.getBoundingClientRect().bottom <= list.getBoundingClientRect().bottom + 2
  })
  assert.equal(await d.locator('.candidate-row').count(), 4)
  assert.equal(await d.getByRole('button', { name: 'Показать ещё', exact: true }).count(), 0)
  await size('candidateMore')
  await d.getByRole('searchbox').fill('Новый сотрудник')
  await p.waitForFunction(
    () => document.querySelectorAll('.candidate-results .candidate-row').length === 1,
  )
  await d.getByText('Новый сотрудник').click()
  await d.getByText('new@example.org').waitFor()
  await d.locator('select').nth(0).selectOption('WORKER')
  await d.locator('select').nth(1).selectOption('d')
  await d.locator('select').nth(2).selectOption('m2')
  await size('dialog')
  await d.getByRole('button', { name: 'Добавить', exact: true }).click()
  await d.getByText(/Повторное назначение/).waitFor()
  assert.equal(await d.locator('.toast').count(), 1)
  await size('modalToast')
  await d.getByRole('button', { name: 'Добавить', exact: true }).click()
  await d.waitFor({ state: 'hidden' })
  await p.getByRole('button', { name: 'Сменить руководителя' }).click()
  await d.getByText('Текущий руководитель').waitFor()
  assert.equal(await d.getByRole('button', { name: /Алексей Орлов/ }).isDisabled(), true)
  const existing = d.getByRole('button', { name: /Александр-Константин/ })
  assert.equal(await existing.isEnabled(), true)
  await size('managerPicker')
  await existing.click()
  await d.locator('.candidate-selected').waitFor()
  assert.equal(
    await d.getByRole('button', { name: 'Сменить руководителя', exact: true }).isEnabled(),
    true,
  )
  await size('managerSelected')
  await d.getByRole('button', { name: 'Изменить', exact: true }).click()
  await d.getByRole('searchbox').waitFor()
  await d.getByRole('button', { name: 'Закрыть' }).click()
  await d.waitFor({ state: 'hidden' })
  await p.goto(origin + '/home')
  await p.getByRole('heading', { name: 'Состояние задач' }).waitFor()
  await size('homeEntry')
  assert.equal(await p.locator('.donut-segment').count(), 5)
  await p.getByRole('button', { name: /Заблокированы/ }).click()
  assert.equal(await p.locator('.donut-label strong').innerText(), '8%')
  await size('home')
  await p.getByRole('link', { name: /Высокая критичность/ }).click()
  assert.equal(await p.getByLabel('Критичность', { exact: true }).inputValue(), 'HIGH')
  await p.getByRole('button', { name: 'Показать ещё', exact: true }).click()
  const secondStatus = p.locator('.risk-card select').nth(1)
  await secondStatus.scrollIntoViewIfNeeded()
  const before = await p.evaluate(() => scrollY)
  assert.ok(before > 0)
  await secondStatus.selectOption('ACKNOWLEDGED')
  await p
    .locator('.risk-card')
    .nth(1)
    .getByText('Учтён', { exact: true })
    .filter({ visible: true })
    .first()
    .waitFor()
  assert.equal(await p.locator('.risk-card').count(), 2)
  assert.ok(
    Math.abs((await p.evaluate(() => scrollY)) - before) < 4,
    'risk status changed scroll offset',
  )
  await p.goto(origin + '/home')
  const beforeChat = chatRequests
  await p.getByRole('textbox', { name: 'Вопрос ассистенту' }).fill('Проверь график работ')
  await p.getByRole('button', { name: 'Отправить вопрос' }).click()
  await p.getByText('Готово', { exact: false }).waitFor()
  assert.equal(await p.locator('.assistant-exchange').count(), 1)
  assert.equal(await p.locator('.assistant-reply .brand-mark').count(), 1)
  assert.equal(chatRequests, beforeChat + 1)
  await size('quickReply')
  await p.goBack()
  await p.goForward()
  await p.locator('.assistant-empty').waitFor()
  assert.equal(chatRequests, beforeChat + 1)
  await p.goto(origin + '/tasks')
  const go = p.getByRole('link', { name: /Перейти к задаче/ }).first()
  await go.waitFor()
  assert.match(await p.locator('.task-created').first().innerText(), /31 дек.*01:15/)
  assert.equal(await p.locator('.tc-list tbody tr a').count(), 4)
  assert.equal(await p.locator('.tc-list tbody tr').first().getAttribute('href'), null)
  if (width === 360) {
    await p.evaluate(() => (document.documentElement.style.fontSize = '125%'))
    await size('listScaled')
    await p.evaluate(() => (document.documentElement.style.fontSize = ''))
  }
  await size('list')
  if (width === 360) {
    await p.getByRole('button', { name: 'Показать ещё', exact: true }).click()
    await p.getByText('Следующая страница').waitFor()
    assert.equal(await p.locator('.tc-list tbody tr a').count(), 5)
    assert.equal(await p.getByRole('button', { name: 'Показать ещё', exact: true }).count(), 0)
    await size('more')
    await p.getByRole('searchbox', { name: 'Поиск задач' }).fill('Плитка')
    await p.waitForFunction(() => document.querySelectorAll('.tc-list tbody tr a').length === 1)
    await p.getByRole('searchbox', { name: 'Поиск задач' }).fill('')
    await p.waitForFunction(() => document.querySelectorAll('.tc-list tbody tr a').length === 4)
  }
  const filter = p.getByLabel('Статус', { exact: true })
  await filter.click()
  await size('select')
  await p.keyboard.press('Escape')
  await go.click()
  const assignee = p.locator('select[name=member]')
  await assignee.waitFor()
  await size('assign')
  await assignee.click()
  await size('options')
  await p.keyboard.press('Escape')
  await assignee.selectOption('m1')
  await p.getByRole('button', { name: 'Назначить', exact: true }).click()
  await p.getByText('Исполнитель обновлён').waitFor()
  await p.getByRole('link', { name: 'Перейти к риску' }).click()
  await p.locator('article[data-selected=true]').waitFor()
  assert.match(p.url(), /risks\?task=w&risk=r/)
  forecast = false
  await p.getByRole('link', { name: 'К задаче', exact: true }).click()
  await p.getByText('AI не выявил рисков').waitFor()
  await p.getByRole('link', { name: 'К задачам', exact: true }).click()
  forecast = true
  await p.getByRole('button', { name: 'Новая задача' }).click()
  await p.keyboard.press('Escape')
  await d.waitFor({ state: 'hidden' })
  await p.getByRole('searchbox', { name: 'Поиск задач' }).fill('Плитка')
  await p.goto(origin + '/reports')
  await p.getByText('Пока нет отчётов').waitFor()
  await p.getByRole('button', { name: 'Создать отчёт', exact: true }).click()
  await d.getByRole('textbox', { name: 'Описание смены' }).fill('Уточнили сроки и поставки')
  await d.getByRole('button', { name: /W-002/ }).click()
  await d.getByRole('button', { name: /Подтвердить готовность/ }).click()
  await size('reportEditor')
  await d.getByRole('button', { name: 'Сохранить отчёт' }).click()
  await d.getByText('Уточнили сроки и поставки').waitFor()
  await d.getByRole('link', { name: /W-002/ }).waitFor()
  await size('reportDetail')
  await d.getByRole('button', { name: 'Редактировать' }).click()
  await d.getByRole('textbox', { name: 'Описание смены' }).fill('Новая версия отчёта')
  await d.getByRole('button', { name: 'Сохранить отчёт' }).click()
  await d.getByText('Новая версия отчёта').waitFor()
  await d.getByRole('button', { name: 'Закрыть' }).click()
  await p.getByRole('button', { name: 'Открыть', exact: true }).waitFor()
  await p.getByRole('button', { name: 'Показать ещё', exact: true }).click()
  await p.getByText('Отчёт рабочего').waitFor()
  assert.equal(await p.locator('.report-list-row').count(), 2)
  await size('reportList')
  await p.goto(origin + '/tasks')
  await p.getByRole('searchbox', { name: 'Поиск задач' }).fill('плитка')
  await p.locator('#active-project').selectOption('p2')
  await p.getByText('Нет задач по выбранным условиям.').waitFor()
  assert.equal(await p.getByRole('searchbox', { name: 'Поиск задач' }).inputValue(), '')
  assert.equal(await p.getByRole('button', { name: 'Новая задача' }).count(), 0)
  assert.equal(await p.getByText(task.title).count(), 0)
  worker = true
  await p.goto(origin + '/risks')
  await p.getByText('Связанные задачи').click()
  await size('risks')
  assert.equal(await p.getByRole('link', { name: /S-001/ }).count(), 0)
  await p.getByRole('link', { name: /W-002/ }).click()
  await p.locator('textarea').fill('Материал получен')
  await size('task')
  assert.equal(await p.getByText(/Назначить исполнителя|Указать объём|Принять работу/).count(), 0)
  await p.getByRole('button', { name: 'Отправить' }).click()
  await p.getByText('Комментарий добавлен').waitFor()
  await size('toast')
  await p.getByRole('button', { name: 'Закрыть уведомление' }).click()
  await p.locator('.toast').waitFor({ state: 'hidden' })
  assert.equal(comment, 'Материал получен')
  assert.deepEqual(errors, [])
  console.log('Passed', width)
  await p.close()
}
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    for (const width of [360, 390, 768, 1024, 1440, 320]) await check(browser, width)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
