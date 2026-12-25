// Exercise the built UI with in-memory fixtures. No live API or email traffic.
import { chromium } from 'playwright-core'
import { readFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
})
try {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  const base = 'https://qless.test'
  const club = {
    id: 'club',
    name: 'Arts & Culture Society',
    email: 'club@example.org',
    plan: 'pro',
    college: 'Campus University',
    created_at: '2026-01-01',
  }
  const event = {
    id: 'event',
    title: 'The annual campus festival',
    slug: 'fest',
    status: 'published',
    theme_color: '#2346bf',
    entry_fee: 100,
    event_date: '2027-01-20T12:00Z',
    venue: 'Main auditorium',
    registration_type: 'native',
    clubs: club,
    form_fields: [
      { id: 'attendee_name', label: 'Full name', required: true, type: 'text' },
      { id: 'attendee_email', label: 'Email', type: 'email', required: true },
    ],
  }
  const registration = {
    id: 'student',
    attendee_name: 'Test Student',
    attendee_email: 'student@example.org',
    status: 'pending',
    created_at: '2026-12-01',
    events: event,
    payment_ref: '123456789012',
    form_data: { attendee_name: 'Test Student' },
  }
  const stats = {
    total_events: 1,
    live_events: 1,
    total_registrations: 1,
    pending_approvals: 1,
    approved: 0,
    rejected: 0,
    scanned: 0,
    total: 1,
    pending: 1,
  }
  const timeline = { '2026-12-01': 1, '2026-12-03': 3, '2026-12-04': 4 }
  const fixtures = {
    '/events': [event],
    '/auth/login': { role: 'club', token: 'fake', club },
    '/auth/me': { club },
    '/dashboard': { stats, timeline, recent_events: [event], recent_registrations: [registration] },
    '/events/event': { event, stats },
    '/events/public/fest': { event },
    '/dashboard/event/event': { stats, timeline },
    '/scanner/volunteers': {
      volunteers: [
        { name: 'Gate volunteer', id: 'v', event_id: 'event', access_code: '1234', is_active: true },
      ],
    },
    '/admin/clubs': { clubs: [club], club },
    '/registrations/event': { registrations: [registration] },
    '/automation/event/mail': { passes: 1, feedback: 0, pending: 0, failed: 0 },
    '/scanner/live/event': { stats: { scanned_in: 0, total_approved: 1 } },
    '/scanner/login': { token: 'fake', event, volunteer: { name: 'Gate volunteer' } },
    '/scanner/scan': {
      result: 'success',
      attendee: { name: 'Test Student' },
      scanned_at: '2026-12-10T12:00Z',
    },
    '/sheets/preview': {
      headers: ['Name', 'Email'],
      preview_rows: [['Test', 'test@example.org']],
      total_rows: 1,
    },
    '/sheets/import': { results: { imported: 1, skipped: 0, failed: 0, errors: [] } },
    '/upload/payment-screenshot': { url: 'test.png' },
    '/registrations/submit/fest': { auto_approved: false },
  }
  page.setDefaultTimeout(5000)
  const issues = []
  page.on('pageerror', (e) => issues.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') issues.push(m.text().slice(0, 100))
  })
  await ctx.routeWebSocket('**/*', () => {})
  await ctx.route('**/*', async (route) => {
    const req = route.request(),
      u = new URL(req.url()),
      p = u.pathname
    if (req.resourceType() === 'document')
      return route.fulfill({ path: 'dist/index.html', contentType: 'text/html' })
    if (u.origin === base && (p.startsWith('/assets/') || p === '/favicon.svg'))
      return route.fulfill({ path: 'dist' + p })
    const key = Object.keys(fixtures).find((k) => p.endsWith(k))
    const json =
      key === '/events'
        ? req.method() === 'GET'
          ? { events: [event, { ...event, id: 'sheet', entry_fee: 0, registration_type: 'sheet' }] }
          : { event }
        : fixtures[key] || {}
    await route.fulfill({ json, headers: { 'access-control-allow-origin': '*' } })
  })
  await page.addInitScript((c) => {
    localStorage.setItem('eventflow_token', 'fake')
    localStorage.setItem('eventflow_club', JSON.stringify(c))
    localStorage.setItem('eventflow_admin_token', 'fake')
    localStorage.setItem('eventflow_volunteer_token', 'fake')
    localStorage.setItem('scanner_event_id', 'event')
  }, club)
  const visit = async (path) => {
    await page.goto(base + path)
    await page.waitForSelector('h1,.gate', { timeout: 5000 })
    await page.evaluate(() => document.fonts.ready)
    if (path === '/scanner/event') await page.waitForSelector('video', { timeout: 5000 })
  }
  const click = async (name) =>
    page.getByRole('button', { name, exact: true }).first().click({ timeout: 3000 })
  const check = async (path) => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    if (overflow > 1) issues.push(path + ' overflow ' + overflow)
    if (overflow > 1) console.log(path, overflow)
  }
  mkdirSync('node_modules/.qa', { recursive: true })
  for (const path of [
    '/',
    '/login',
    '/signup',
    '/pricing',
    '/dashboard',
    '/events',
    '/events/new',
    '/events/event',
    '/volunteers',
    '/import',
    '/profile',
    '/settings',
    '/register/fest',
    '/register/fest/success',
    '/scanner/login',
    '/scanner/event',
    '/admin/login',
    '/admin/dashboard',
    '/admin/create-club',
    '/missing',
  ]) {
    await page.setViewportSize({ width: 1440, height: 950 })
    await visit(path)
    if (path === '/')
      console.log(
        'fonts',
        await page.evaluate(() => [...document.fonts].map((f) => [f.family, f.status])),
      )
    for (const width of [1440, 1024, 768, 390, 375, 320]) {
      await page.setViewportSize({ width, height: 900 })
      await check(path + ' ' + width)
      if (path === '/scanner/event' && width === 390) {
        await page.waitForTimeout(500)
        await page.waitForSelector('video')
      }
      if (
        [1440, 390].includes(width) &&
        ['/', '/dashboard', '/login', '/events/event', '/register/fest', '/scanner/event'].includes(path)
      )
        await page.screenshot({
          path: 'node_modules/.qa/' + (path.slice(1).replace('/', '-') || 'home') + width + '.png',
        })
    }
    if (path === '/') {
      await click('Menu')
      await page.getByText('FAQs', { exact: true }).click()
    }
    if (path === '/events/event') {
      await click('Links & actions')
      await check('event actions')
      await click('Links & actions')
      await click('Review')
      await page.keyboard.press('Escape')
      await click('Payments & email')
      await check('payments')
      await click('Attendance')
      await click('Event details')
    }
    if (path === '/dashboard') {
      await click('Navigation menu')
      await page.getByRole('link', { name: 'Events', exact: true }).click()
    }
    console.log('checked', path)
  }
  console.log('initial issues', issues)
  await visit('/login')
  await page.locator('input[name=email]').fill('club@example.org')
  await page.locator('input[name=password]').fill('demo')
  await click('Sign in')
  await page.waitForURL('**/dashboard')
  await visit('/admin/create-club')
  await page.getByLabel('Club name').fill(club.name)
  await page.getByLabel('Organizer email').fill(club.email)
  await click('Generate')
  await click('Create account')
  await page.getByText('Copy password').waitFor()
  await visit('/events/new')
  await page.getByLabel('Event name').fill('Test event')
  await click('Choose registration')
  await click('Add question')
  await page.getByLabel('Question', { exact: true }).fill('Registration number')
  await click('Review event')
  await click('Save draft')
  await page.waitForURL('**/events/event')
  await visit('/import?event=sheet')
  await page.getByLabel('Google Sheets URL').fill('https://docs.google.com/spreadsheets/d/mock')
  await click('Preview rows')
  await click('Import registrations')
  await page.getByText('Import complete').waitFor()
  await visit('/register/fest')
  await page.getByLabel('Full name').fill('Student')
  await page.locator('input[type=email]').fill('student@example.org')
  await page.getByLabel('UTR').fill('123456789012')
  await page.locator('input[type=file]').setInputFiles('node_modules/.qa/home390.png')
  await click('Submit registration')
  await page.waitForURL('**/fest/success')
  await visit('/scanner/login?event=event')
  await page.getByLabel('Volunteer code').fill('1234')
  await click('Open scanner')
  await click('Enter QR text')
  await page.getByLabel('Signed QR text').fill('fake')
  await click('Check pass')
  await page.getByText('Entry granted').waitFor()
  await visit('/')
  await page.setViewportSize({ width: 720, height: 450 })
  await check('200% equivalent CSS viewport')
  await page.keyboard.press('Tab')
  assert.ok(await page.locator(':focus-visible').count())
  assert.deepEqual(issues, [])
  console.log('Interface checks passed')
} finally {
  await browser.close()
}
