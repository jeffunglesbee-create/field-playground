import { chromium } from 'playwright'
import { spawn } from 'node:child_process'

const origin = 'http://127.0.0.1:4173'
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], { stdio: 'ignore' })
let browser
try {
  let ready = false
  for (let i = 0; i < 40; i++) {
    try { const r = await fetch(origin + '/atlas'); if (r.ok) { ready = true; break } } catch {}
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  if (!ready) throw new Error('Vite did not become ready.')
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] })
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(origin + '/atlas', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: /Live GIO/ }).click()
  await page.getByText('FIELD.GIO.V1').waitFor()
  const slateResponsePromise = page.waitForResponse(r => r.url().includes('/v2/games?') && r.status() === 200, { timeout: 30000 })
  await page.getByRole('button', { name: /Load relay slate/ }).click()
  const slateResponse = await slateResponsePromise
  const slate = await slateResponse.json()
  console.log(`ATLAS browser loaded /atlas; relay slate HTTP 200; ${slate.games?.length ?? 0} games`)
  if (Array.isArray(slate.games) && slate.games.length) {
    const eventSelect = page.getByRole('combobox', { name: /Event ID/ })
    await eventSelect.waitFor({ state: 'visible' })
    const options = await eventSelect.locator('option').count()
    if (options < 2) throw new Error('Relay slate loaded but no selectable event IDs were rendered.')
    await eventSelect.selectOption({ index: 1 })
    const selectedEvent = await eventSelect.inputValue()
    if (!selectedEvent) throw new Error('Selecting a slate event did not set an event ID.')
    const gioResponsePromise = page.waitForResponse(r => r.url().includes('/v2/gio?') && r.status() === 200, { timeout: 30000 })
    await page.getByRole('button', { name: /Fetch GIO/ }).click()
    const gioResponse = await gioResponsePromise
    const gio = await gioResponse.json()
    await page.getByText('LIVE RELAY RECORD').waitFor({ timeout: 10000 })
    const evidenceRows = await page.locator('[class*="evidenceRow"]').count()
    if (gio.schema !== 'field.gio.v1' || evidenceRows < 1) throw new Error('Live GIO rendered without a valid schema or evidence rows.')
    console.log(`ATLAS browser rendered ${gio.id}; ${evidenceRows} evidence rows; schema ${gio.schema}`)
  } else {
    console.log('No games on the returned slate; UI connection verified, record render skipped.')
  }
  await page.getByRole('button', { name: /Journalism/ }).click()
  await page.getByRole('heading', { name: /Inspect the evidence behind the story/ }).waitFor()
  await page.getByRole('button', { name: /Fetch archive intelligence|Load archive intelligence/ }).waitFor()
  console.log('ATLAS browser rendered the relay-owned archive journalism workspace')
  if (errors.length) throw new Error('Browser runtime errors: ' + errors.join('; '))
  console.log('ATLAS browser smoke PASS')
} finally {
  if (browser) await browser.close()
  server.kill('SIGTERM')
}
