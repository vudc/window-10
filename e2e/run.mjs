import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { regressions } from './regressions.mjs'
import { scenarios } from './scenarios.mjs'

const PORT = process.env.E2E_PORT ?? '4517'
const BASE_URL = process.env.E2E_URL ?? `http://localhost:${PORT}/`
const SCREENSHOTS = 'e2e/screenshots'
const PARALLEL = 6
const IGNORED_ERRORS = /Failed to load resource|Content Security|frame/i

const readFiles = () =>
    new Promise((resolve, reject) => {
        const request = indexedDB.open('window-10')
        request.onsuccess = () => {
            const all = request.result.transaction('files').objectStore('files').getAll()
            all.onsuccess = () => {
                request.result.close()
                resolve(all.result)
            }
            all.onerror = () => reject(all.error)
        }
    })

const helpersFor = (page) => ({
    page,
    assert,
    shot: (name) => page.screenshot({ path: `${SCREENSHOTS}/${name}.png` }),
    win: (appId) => page.locator(`[data-window="${appId}"]`),
    start: async (app) => {
        await page.getByRole('button', { name: 'Start', exact: true }).first().click()
        await page.locator('[aria-label="Start menu"]').getByRole('button', { name: app, exact: true }).first().click()
        await page.waitForTimeout(450)
    },
    menu: async (...labels) => {
        for (const label of labels) await page.locator('[role^=menuitem]', { hasText: label }).last().click()
    },
    fs: async () => {
        await page.waitForTimeout(80)
        return page.evaluate(readFiles)
    },
    settings: () => page.evaluate(() => JSON.parse(localStorage.getItem('window-10:settings')))
})

const runScenario = async (browser, [name, scenario, { boot, ...options } = {}]) => {
    const context = await browser.newContext({
        viewport: { width: 1366, height: 768 },
        permissions: ['clipboard-read', 'clipboard-write'],
        ...options
    })
    const page = await context.newPage()
    const errors = []
    page.setDefaultTimeout(6000)
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
        const { url } = message.location()
        // Embedded sites log their own errors
        const embedded = /^https?:/.test(url) && !url.startsWith(BASE_URL)
        if (message.type() === 'error' && !embedded && !IGNORED_ERRORS.test(message.text())) errors.push(message.text())
    })
    if (!boot) await page.addInitScript(() => sessionStorage.setItem('window-10:signed-in', '1'))
    const helpers = helpersFor(page)
    try {
        await page.goto(BASE_URL)
        await scenario(helpers)
        assert.deepEqual(errors, [])
        console.log(`PASS ${name}`)
    } catch (error) {
        process.exitCode = 1
        console.log(`FAIL ${name}\n    ${error.message.split('\n').slice(0, 9).join('\n    ')}`)
        errors.forEach((text) => console.log(`    page error: ${text}`))
        await helpers.shot(`fail-${name.replace(/\W+/g, '-')}`).catch(() => {})
    }
    await context.close()
}

const isUp = () =>
    fetch(BASE_URL).then(
        (response) => response.ok,
        () => false
    )

const startServer = async () => {
    if (process.env.E2E_URL) return null
    if (await isUp()) throw new Error(`Port ${PORT} is already in use. Set E2E_PORT to a free port.`)
    const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', PORT], { stdio: 'ignore' })
    for (let attempt = 0; attempt < 100; attempt++) {
        if (server.exitCode !== null) throw new Error('The server did not start. Run "npm run build" first.')
        if (await isUp()) return server
        await new Promise((resolve) => setTimeout(resolve, 200))
    }
    server.kill()
    throw new Error('The server did not answer in time.')
}

mkdirSync(SCREENSHOTS, { recursive: true })
const filters = process.argv.slice(2)
const queue = [...regressions, ...scenarios].filter(([name]) => !filters.length || filters.some((filter) => name.includes(filter)))
const server = await startServer()
try {
    const browser = await chromium.launch({ channel: 'chrome' })
    const worker = async () => {
        while (queue.length) await runScenario(browser, queue.shift())
    }
    await Promise.all(Array.from({ length: PARALLEL }, worker))
    await browser.close()
} finally {
    server?.kill()
}
