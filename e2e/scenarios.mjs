import { readFileSync } from 'node:fs'

const box = async (l) => await l.boundingBox()
const drag = async (page, from, to, steps = 12) => {
    await page.mouse.move(...from)
    await page.mouse.down()
    await page.mouse.move(...to, { steps })
    await page.mouse.up()
    await page.waitForTimeout(250)
}
export const scenarios = [
    [
        'boot lock power',
        async ({ page, assert, shot }) => {
            await page.getByRole('button', { name: 'Unlock' }).waitFor()
            await shot('lock')
            await page.getByRole('button', { name: 'Unlock' }).click()
            await page.waitForTimeout(500)
            await shot('signin')
            await page.keyboard.press('Enter')
            await page.getByRole('button', { name: 'Unlock' }).waitFor({ state: 'detached' })
            await page.getByRole('status').filter({ hasText: 'Welcome to Windows' }).waitFor()
            await shot('desktop')
            await page.getByRole('button', { name: 'Start', exact: true }).click()
            await page.waitForTimeout(300)
            await shot('start')
            await page.getByRole('button', { name: 'Power' }).click()
            await page.getByRole('menuitem', { name: 'Shut down' }).click()
            await page.getByRole('button', { name: 'Turn on' }).click()
            await page.getByRole('button', { name: 'Unlock' }).waitFor()
        },
        { boot: true }
    ],
    [
        'window management',
        async ({ page, assert, win, start, shot }) => {
            await start('Notepad')
            const w = win('notepad')
            const b = await box(w)
            const grip = [b.x + 200, b.y + 15]
            await drag(page, grip, [grip[0] + 100, grip[1] + 60])
            let n = await box(w)
            assert.ok(Math.abs(n.x - b.x - 100) < 2 && Math.abs(n.y - b.y - 60) < 2, 'drag')
            await drag(page, [n.x + 200, n.y + 15], [2, 350])
            n = await box(w)
            assert.deepEqual([n.x, n.y, n.width, n.height], [0, 0, 683, 728])
            await drag(page, [200, 15], [500, 200])
            n = await box(w)
            assert.equal(Math.round(n.width), Math.round(b.width))
            await w.locator('[data-title-bar]').dblclick()
            await page.waitForTimeout(250)
            n = await box(w)
            assert.equal(n.width, 1366)
            await w.getByRole('button', { name: 'Restore' }).click()
            await page.waitForTimeout(250)
            await page.getByRole('button', { name: 'Dismiss' }).click()
            n = await box(w)
            await drag(page, [n.x + n.width + 1, n.y + n.height + 1], [n.x + n.width + 60, n.y + n.height + 40])
            const r = await box(w)
            assert.ok(Math.abs(r.width - n.width - 60) < 3, `resize ${n.width} ${r.width}`)
            await start('Calculator')
            await start('File Explorer')
            await page.getByRole('button', { name: 'Task View' }).click()
            await page.waitForTimeout(400)
            await shot('taskview')
            await page.getByRole('button', { name: /Switch to Calculator/ }).click()
            await page.waitForTimeout(350)
            assert.equal(await page.evaluate(() => document.activeElement.closest('[data-window]')?.dataset.window), 'calculator')
            await page.locator('[data-taskbar-app=calculator]').click()
            await page.waitForTimeout(300)
            assert.ok(!(await win('calculator').isVisible()))
            await page.locator('[data-taskbar-app=calculator]').click()
            await page.waitForTimeout(300)
            assert.ok(await win('calculator').isVisible())
            await page.getByRole('button', { name: 'Show desktop' }).click()
            await page.waitForTimeout(300)
            assert.ok(!(await win('notepad').isVisible()))
            await page.getByRole('button', { name: 'Show desktop' }).click()
            await page.waitForTimeout(300)
            assert.ok(await win('notepad').isVisible())
            await win('calculator').getByRole('button', { name: 'Close' }).click()
            await win('calculator').waitFor({ state: 'detached' })
        }
    ],
    [
        'notepad',
        async ({ page, assert, win, start, menu, fs, shot }) => {
            await start('Notepad')
            await page.keyboard.type('hello world hello')
            await win('notepad').getByRole('button', { name: 'Close' }).click()
            await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click()
            await win('notepad').locator('textarea').click()
            await page.keyboard.press('Control+s')
            await page.getByLabel('File name').fill('mine')
            await page.keyboard.press('Enter')
            assert.ok(
                Object.values(await fs()).some(
                    (n) => n.name === 'mine.txt' && n.content === 'hello world hello' && n.parentId === 'documents'
                )
            )
            await win('notepad').getByRole('menuitem', { name: 'Edit' }).click()
            await menu('Find and Replace')
            await page.getByLabel('Find what').fill('hello')
            await page.getByLabel('Replace with').fill('bye')
            await page.keyboard.press('Enter')
            await page.getByRole('button', { name: 'Replace' }).click()
            await page.getByRole('button', { name: 'Replace' }).click()
            assert.equal(await win('notepad').locator('textarea').inputValue(), 'bye world bye')
            await shot('notepad')
            await page.getByRole('button', { name: 'OK' }).click()
            await win('notepad').getByRole('button', { name: 'Close', exact: true }).click()
            await page.getByRole('alertdialog').getByRole('button', { name: 'Save', exact: true }).click()
            await win('notepad').waitFor({ state: 'detached' })
            assert.ok(Object.values(await fs()).some((n) => n.content === 'bye world bye'))
            await page.reload()
            await start('File Explorer')
            const e = win('explorer')
            await e.getByRole('button', { name: 'Documents' }).last().dblclick()
            await e.locator('[data-item="mine.txt"]').dblclick()
            await page.waitForTimeout(500)
            assert.equal(await win('notepad').locator('textarea').inputValue(), 'bye world bye')
        }
    ],
    [
        'explorer',
        async ({ page, assert, win, start, menu, fs, shot }) => {
            await start('File Explorer')
            const e = win('explorer')
            await shot('explorer-pc')
            await e.getByRole('button', { name: 'Documents' }).last().dblclick()
            await e.getByRole('button', { name: 'New folder' }).click()
            await page.keyboard.type('Work')
            await page.keyboard.press('Enter')
            await e.locator('[data-item="Work"]').waitFor()
            await e.locator('[data-item="Ideas.txt"]').dragTo(e.locator('[data-item="Work"]'))
            await e.locator('[data-item="Ideas.txt"]').waitFor({ state: 'detached' })
            await e.locator('[data-item="Shopping list.txt"]').click()
            await page.keyboard.press('Control+c')
            await page.keyboard.press('Control+v')
            await e.locator('[data-item="Shopping list - Copy.txt"]').click()
            await page.keyboard.press('F2')
            await page.keyboard.type('Renamed')
            await page.keyboard.press('Enter')
            await e.locator('[data-item="Renamed.txt"]').click()
            await page.waitForTimeout(100)
            await shot('explorer-docs')
            await page.keyboard.press('Delete')
            await e.locator('[data-item="Renamed.txt"]').waitFor({ state: 'detached' })
            await e.locator('[data-item="Work"]').dblclick()
            await e.locator('[data-item="Ideas.txt"]').waitFor()
            await e.getByRole('button', { name: 'Back' }).click()
            await e.locator('[data-item="Work"]').waitFor()
            await e.locator('[data-address]').click({ position: { x: 400, y: 12 } })
            await page.keyboard.type('C:\\Users\\Guest\\Pictures')
            await page.keyboard.press('Enter')
            await e.locator('[data-item="Lake.svg"]').waitFor()
            await e.getByRole('tab', { name: 'View' }).click()
            await e.getByRole('button', { name: 'Large icons' }).click()
            await page.waitForTimeout(300)
            await shot('explorer-pics')
            await e.getByLabel(/^Search/).fill('night')
            assert.equal(await e.locator('[data-item]').count(), 1)
            await page.locator('[data-icon="Recycle Bin"]').dblclick({ position: { x: 10, y: 10 } })
            const r = win('explorer').last()
            await r.locator('[data-item="Renamed.txt"]').click({ button: 'right' })
            await menu('Restore')
            await page.waitForTimeout(200)
            assert.equal(Object.values(await fs()).find((n) => n.name === 'Renamed.txt').parentId, 'documents')
        }
    ],
    [
        'desktop',
        async ({ page, assert, menu, fs, settings, shot, win }) => {
            await page.locator('[data-desktop]').click({ button: 'right', position: { x: 700, y: 300 } })
            await page.locator('[role^=menuitem]', { hasText: 'New' }).hover()
            await page.waitForTimeout(150)
            await shot('ctxmenu')
            await menu('Folder')
            await page.keyboard.type('Stuff')
            await page.keyboard.press('Enter')
            await page.locator('[data-icon="Stuff"]').waitFor()
            await page.locator('[data-icon="Welcome.txt"]').dragTo(page.locator('[data-desktop]'), { targetPosition: { x: 600, y: 200 } })
            await page.waitForTimeout(200)
            let b = await box(page.locator('[data-icon="Welcome.txt"]'))
            assert.ok(b.x > 500 && b.x < 620, 'icon moved ' + b.x)
            await page.reload()
            await page.locator('[data-icon="Welcome.txt"]').waitFor()
            assert.equal((await box(page.locator('[data-icon="Welcome.txt"]'))).x, b.x)
            await drag(page, [1000, 600], [3, 3])
            assert.equal(await page.locator('[data-icon][aria-pressed=true]').count(), await page.locator('[data-icon]').count())
            await page.locator('[data-icon="Welcome.txt"]').dragTo(page.locator('[data-icon="Stuff"]'))
            await page.waitForTimeout(200)
            await page.locator('[data-desktop]').click({ position: { x: 900, y: 500 } })
            await page.locator('[data-icon="Stuff"]').dragTo(page.locator('[data-icon="Recycle Bin"]'))
            await page.waitForTimeout(200)
            assert.equal(Object.values(await fs()).find((n) => n.name === 'Stuff').parentId, 'recycle')
            await page.locator('[data-icon="Recycle Bin"]').click({ button: 'right' })
            await menu('Empty Recycle Bin')
            await page.getByRole('button', { name: 'Yes' }).click()
            await page.waitForTimeout(200)
            assert.ok(!Object.values(await fs()).some((n) => n.name === 'Stuff'))
            await page.locator('[data-desktop]').click({ button: 'right', position: { x: 700, y: 300 } })
            await page.keyboard.press('ArrowDown')
            await page.keyboard.press('ArrowRight')
            await page.waitForTimeout(100)
            await page.keyboard.press('ArrowDown')
            await page.keyboard.press('Enter')
            await page.waitForTimeout(150)
            assert.equal((await settings()).iconSize, 'large')
        }
    ],
    [
        'calculator terminal',
        async ({ page, assert, win, start, shot, fs }) => {
            await start('Calculator')
            await page.keyboard.type('12*12')
            await page.keyboard.press('Enter')
            assert.equal(await win('calculator').getByRole('status').textContent(), '144')
            await shot('calc')
            await start('Command Prompt')
            const t = async (s) => {
                await page.keyboard.type(s)
                await page.keyboard.press('Enter')
            }
            await t('cd Desktop')
            await t('echo hi there > note.txt')
            await t('dir')
            await t('type note.txt')
            await page.waitForTimeout(150)
            await shot('terminal')
            assert.match(await win('terminal').locator('pre').textContent(), /hi there\n/)
            await page.locator('[data-icon="note.txt"]').waitFor()
            await t('start calc')
            await page.waitForTimeout(300)
            assert.equal(await win('calculator').count(), 2)
            await page.locator('[data-taskbar-app=terminal]').click()
            await page.waitForTimeout(200)
            await t('exit')
            await win('terminal').waitFor({ state: 'detached' })
        }
    ],
    [
        'paint photos',
        async ({ page, assert, win, start, menu, fs, settings, shot }) => {
            await start('Paint')
            const c = win('paint').locator('canvas')
            const b = await box(c)
            await win('paint').getByLabel('Color #ed1c24').click()
            await drag(page, [b.x + 50, b.y + 50], [b.x + 300, b.y + 200])
            await win('paint').getByRole('button', { name: 'Rectangle' }).click()
            await drag(page, [b.x + 350, b.y + 60], [b.x + 550, b.y + 200])
            await win('paint').getByRole('button', { name: 'Fill with color' }).click()
            await win('paint').getByLabel('Color #00a2e8').click()
            await page.mouse.click(b.x + 450, b.y + 120)
            const px = (x, y) => c.evaluate((el, [x, y]) => Array.from(el.getContext('2d').getImageData(x, y, 1, 1).data), [x, y])
            assert.deepEqual(await px(450, 120), [0, 162, 232, 255])
            assert.deepEqual(await px(10, 10), [255, 255, 255, 255])
            await shot('paint')
            await page.keyboard.press('Control+z')
            assert.deepEqual(await px(450, 120), [255, 255, 255, 255])
            await page.keyboard.press('Control+y')
            await page.keyboard.press('Control+s')
            await page.getByLabel('File name').fill('art')
            await page.keyboard.press('Enter')
            await page.waitForTimeout(300)
            assert.ok(Object.values(await fs()).some((n) => n.name === 'art.png' && n.content.startsWith('data:image/png')))
            await win('paint').getByRole('menuitem', { name: 'File' }).click()
            await menu('Set as desktop background')
            assert.equal((await settings()).wallpaper, 'wallpaper-copy')
            await win('paint').getByRole('button', { name: 'Close', exact: true }).click()
            await start('Photos')
            await page.waitForTimeout(400)
            await shot('photos')
            await win('photos').getByRole('button', { name: 'art.png' }).click()
            await win('photos').getByRole('button', { name: 'Next' }).click()
            await page.waitForTimeout(200)
            await shot('photo')
        }
    ],
    [
        'settings',
        async ({ page, assert, win, start, settings, shot }) => {
            await start('Settings')
            const s = win('settings')
            await s.getByRole('button', { name: 'Colors', exact: true }).click()
            await s.getByLabel('Choose your default app mode').selectOption('dark')
            await s.getByLabel('Accent #e81123').click()
            await page.waitForTimeout(200)
            await shot('settings-dark')
            for (const p of [
                'Display',
                'Sound',
                'Notifications & actions',
                'Storage',
                'About',
                'Background',
                'Taskbar',
                'Wi-Fi & airplane mode',
                'Date & time'
            ]) {
                await s.getByRole('button', { name: p, exact: true }).click()
                await s.getByRole('heading', { level: 1, name: p }).waitFor()
            }
            await s.getByRole('switch', { name: '24-hour' }).click()
            await s.getByRole('button', { name: 'Background', exact: true }).click()
            await s.getByRole('button', { name: 'Picture 4' }).click()
            await page.waitForTimeout(250)
            await shot('settings-bg')
            const v = await settings()
            assert.equal(v.theme, 'dark')
            assert.equal(v.clock24, true)
            assert.match(v.wallpaper, /night/)
            await s.getByRole('button', { name: 'Storage', exact: true }).click()
            await s.getByRole('button', { name: 'Get started' }).click()
            await Promise.all([page.waitForNavigation(), page.getByRole('button', { name: 'Reset', exact: true }).click()])
            await page.locator('[data-desktop]').waitFor()
            assert.equal((await settings()).theme, 'light')
        }
    ],
    [
        'flyouts search',
        async ({ page, assert, win, shot, settings }) => {
            for (const [n, l] of [
                [/HOME: connected/, 'Network'],
                [/Speakers/, 'Volume'],
                [/Battery/, 'Battery'],
                ['Input language', 'Input language'],
                [/20\d\d$/, 'Calendar'],
                ['Action center', 'Action center']
            ]) {
                await page.getByRole('toolbar').getByRole('button', { name: n }).click()
                await page.locator(`[data-flyout][aria-label="${l}"]`).waitFor()
                await page.waitForTimeout(250)
                await shot('fly-' + l.replace(' ', ''))
            }
            await page.getByRole('button', { name: 'Night light' }).click()
            assert.equal((await settings()).nightLight, true)
            await page.keyboard.press('Escape')
            await page.waitForTimeout(100)
            assert.equal(await page.locator('[data-flyout]').count(), 0)
            await page.getByRole('button', { name: 'Start', exact: true }).click()
            await page.keyboard.type('welc')
            await page.waitForTimeout(250)
            await shot('search')
            assert.equal(await page.getByLabel('Search', { exact: true }).inputValue(), 'welc')
            await page.keyboard.press('Enter')
            await win('notepad').waitFor()
            assert.match(await win('notepad').locator('textarea').inputValue(), /Welcome/)
        }
    ],
    [
        'vscode opens this repository',
        async ({ page, win, shot }) => {
            await page.locator('[data-icon="Visual Studio Code"]').dblclick()
            await win('vscode').waitFor()
            const editor = page.frameLocator('iframe[title="window-10 repository"]')
            await editor.getByRole('treeitem', { name: 'next.config.js' }).first().waitFor({ timeout: 40000 })
            await shot('vscode')
        }
    ],
    [
        'games edge taskmgr',
        async ({ page, assert, win, start, shot, menu }) => {
            await start('Minesweeper')
            await win('minesweeper').locator('[data-cell="40"]').click()
            await win('minesweeper').locator('[data-cell="0"]').click({ button: 'right' })
            await page.waitForTimeout(100)
            await shot('mines')
            await win('minesweeper').getByRole('menuitem', { name: 'Game' }).click()
            await menu('Expert')
            await page.waitForTimeout(300)
            await shot('mines-expert')
            await start('Microsoft Edge')
            const e = win('edge')
            await page.waitForTimeout(300)
            await shot('edge')
            await e.getByLabel('Address bar').fill('example.com')
            await page.keyboard.press('Enter')
            await page.waitForTimeout(2500)
            assert.match(await page.frames()[1].content(), /Example Domain/)
            await e.getByRole('button', { name: 'Back' }).click()
            await e.getByText('Where to next?').waitFor()
            await e.getByRole('button', { name: 'New tab', exact: true }).click()
            assert.equal(await e.getByRole('tab').count(), 2)
            await start('Task Manager')
            const t = win('taskmgr')
            await t.getByRole('button', { name: /Minesweeper/ }).click()
            await shot('taskmgr')
            await t.getByRole('button', { name: 'End task' }).click()
            await win('minesweeper').waitFor({ state: 'detached' })
            await t.getByRole('tab', { name: 'Performance' }).click()
            await page.waitForTimeout(3200)
            await shot('perf')
        }
    ],
    [
        'rename in both places',
        async ({ page, assert, win, start, fs }) => {
            await start('File Explorer')
            const e = win('explorer')
            await e.getByRole('button', { name: 'Desktop' }).last().dblclick()
            await e.getByRole('button', { name: 'New folder' }).click()
            await page.keyboard.type('Both')
            await page.keyboard.press('Enter')
            await e.locator('[data-item="Both"]').waitFor()
            await page.locator('[data-icon="Both"]').waitFor()
        }
    ],
    [
        'virtual desktops and switcher',
        async ({ page, assert, win, start, shot }) => {
            await start('Notepad')
            await page.keyboard.press('Control+Alt+n')
            await page.waitForTimeout(150)
            assert.ok(!(await win('notepad').isVisible()))
            await start('Calculator')
            await start('Paint')
            assert.equal(await page.locator('[data-taskbar-app=calculator]').count(), 1)
            await page.keyboard.down('Control')
            await page.keyboard.press('Backquote')
            await page.waitForTimeout(80)
            await shot('switcher')
            await page.keyboard.up('Control')
            await page.waitForTimeout(100)
            assert.equal(await page.evaluate(() => document.activeElement.closest('[data-window]')?.dataset.window), 'calculator')
            await page.getByRole('button', { name: 'Task View' }).click()
            await page.waitForTimeout(350)
            await shot('desktops')
            await page.getByRole('button', { name: 'Close Desktop 2' }).click()
            await page.waitForTimeout(300)
            assert.equal(await page.getByRole('button', { name: /^Switch to/ }).count(), 3)
            await page.keyboard.press('Escape')
            assert.ok(await win('notepad').isVisible())
        }
    ],
    [
        'snap assist and session',
        async ({ page, assert, win, start, shot }) => {
            await start('Calculator')
            await start('File Explorer')
            const e = win('explorer')
            await e.getByRole('button', { name: 'Pictures' }).last().dblclick()
            await e.locator('[data-item="Lake.svg"]').waitFor()
            const b = await box(e)
            await drag(page, [b.x + 200, b.y + 15], [2, 350])
            await page.waitForTimeout(200)
            await shot('assist')
            await page.locator('[aria-label="Snap assist"]').getByRole('button').click()
            await page.waitForTimeout(250)
            const c = await box(win('calculator'))
            assert.deepEqual([c.x, c.width], [683, 683])
            await page.reload()
            await e.locator('[data-item="Lake.svg"]').waitFor()
            await page.waitForTimeout(400)
            assert.equal((await box(win('calculator'))).x, 683)
            assert.equal((await box(e)).width, 683)
        }
    ],
    [
        'run and quick links',
        async ({ page, assert, win, shot }) => {
            const run = async (t) => {
                await page.getByRole('button', { name: 'Start', exact: true }).click({ button: 'right' })
                await page.getByRole('menuitem', { name: 'Run' }).click()
                await page.getByLabel('Open:').fill(t)
                await shot('run')
                await page.keyboard.press('Enter')
                await page.waitForTimeout(400)
            }
            await run('calc')
            assert.ok(await win('calculator').isVisible())
            await run('C:\\Users\\Guest\\Documents')
            assert.ok(await win('explorer').locator('[data-item="Ideas.txt"]').isVisible())
            await run('nonsense')
            await page.getByRole('alertdialog').getByRole('button', { name: 'OK' }).click()
            await page.getByRole('button', { name: 'Cancel' }).click()
        }
    ],
    [
        'solitaire',
        async ({ page, assert, win, start, shot }) => {
            await start('Solitaire')
            const s = win('solitaire')
            await s.getByRole('button', { name: /Draw a card, 24/ }).click()
            assert.equal(await s.locator('[data-pile=waste] [data-card]').count(), 1)
            await shot('solitaire')
            await page.keyboard.press('Control+z')
            assert.equal(await s.locator('[data-pile=waste] [data-card]').count(), 0)
            const R = 'A23456789TJQK',
                parse = (t) => ({ r: R.indexOf(t.replace('10', 'T')[0]), red: /[♥♦]/.test(t) })
            let moved = false
            for (let i = 0; i < 60 && !moved; i++) {
                const cards = []
                for (const pile of ['waste', ...[0, 1, 2, 3, 4, 5, 6].map((n) => 'tableau-' + n)]) {
                    const l = s.locator(`[data-pile=${pile}] [data-card]`).last()
                    if (await l.count()) cards.push({ pile, l, ...parse(await l.getAttribute('data-card')) })
                }
                for (const a of cards)
                    for (const b of cards)
                        if (!moved && a !== b && b.pile !== 'waste' && a.red !== b.red && a.r === b.r - 1) {
                            const f = await box(a.l),
                                t = await box(b.l)
                            await drag(page, [f.x + 20, f.y + 12], [t.x + 22, t.y + 40])
                            const text = await a.l.count()
                            moved = (await s.locator(`[data-pile=${b.pile}] [data-card]`).count()) >= 2
                        }
                if (!moved) await page.keyboard.press(' ')
            }
            assert.ok(moved, 'dragged a card')
        }
    ],
    [
        'clock',
        async ({ page, assert, win, start, shot }) => {
            await page.clock.install({ time: new Date(2026, 5, 1, 6, 59, 30) })
            await page.reload()
            await page.locator('[data-desktop]').waitFor()
            await page.getByRole('button', { name: 'Start', exact: true }).click()
            await page.getByRole('button', { name: 'Alarms & Clock' }).first().click()
            await page.clock.runFor(500)
            const c = win('clock')
            await c.getByLabel('Alarm name').fill('Wake up')
            await c.getByRole('button', { name: 'Add' }).click()
            await shot('clock')
            await c.getByRole('tab', { name: 'World' }).click()
            await page.clock.runFor(100)
            await shot('world')
            await c.getByRole('tab', { name: 'Timer' }).click()
            await c.getByLabel('Minutes').fill('1')
            await c.getByRole('button', { name: 'Start' }).last().click()
            await c.getByRole('button', { name: 'Close' }).click()
            await page.clock.runFor(400)
            await page.clock.runFor(32000)
            const d = page.getByRole('alertdialog')
            await d.getByText('Wake up').waitFor()
            await d.getByRole('button', { name: 'Dismiss' }).click()
            await page.clock.runFor(60000)
            await d.getByText('timer is done').waitFor()
        }
    ],
    [
        'sticky notes',
        async ({ page, assert, win, start, shot }) => {
            await start('Sticky Notes')
            await win('sticky-notes').getByRole('button', { name: 'New note' }).click()
            await page.waitForTimeout(300)
            await page.keyboard.type('Buy milk')
            await page.getByLabel('Note color #cbf1c4').click()
            await page.waitForTimeout(100)
            await shot('notes')
            await page.reload()
            await page.waitForTimeout(500)
            assert.equal(await page.getByLabel('Note', { exact: true }).inputValue(), 'Buy milk')
        }
    ],
    [
        'import export media',
        async ({ page, assert, win, start, fs, settings, shot, menu }) => {
            const big = Buffer.alloc(9 * 1024 * 1024)
            readFileSync('public/favicon.ico').copy(big)
            await page.locator('[data-desktop]').click({ button: 'right', position: { x: 700, y: 300 } })
            await page.locator('[role^=menuitem]', { hasText: 'New' }).hover()
            const [ch] = await Promise.all([page.waitForEvent('filechooser'), menu('Import from this device')])
            await ch.setFiles([
                { name: 'big.png', mimeType: 'image/png', buffer: big },
                { name: 'data.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b') },
                { name: 'thing.zip', mimeType: 'application/zip', buffer: Buffer.from([1, 2, 3]) }
            ])
            await page.locator('[data-icon="thing.zip"]').waitFor()
            await page.locator('[data-icon="big.png"]').click({ button: 'right' })
            await menu('Set as desktop background')
            await page.waitForTimeout(600)
            await page.reload()
            await page.locator('[data-icon="big.png"]').waitFor()
            assert.equal((await fs()).find((n) => n.name === 'big.png').content.length > 9e6, true)
            assert.match(await page.locator('[data-desktop]').evaluate((e) => e.parentElement.style.backgroundImage), /blob:/)
            await page.waitForTimeout(500)
            await shot('import')
            await page.locator('[data-icon="thing.zip"]').dblclick()
            await page.getByText('No app here can open').waitFor()
            await page.getByRole('button', { name: 'OK' }).click()
            await page.locator('[data-icon="data.csv"]').click({ button: 'right' })
            const [dl] = await Promise.all([page.waitForEvent('download'), menu('Download to this device')])
            assert.equal(readFileSync(await dl.path(), 'utf8'), 'a,b')
            await page.evaluate(() => {
                const d = new DataTransfer()
                d.items.add(new File(['dropped'], 'drop.txt', { type: 'text/plain' }))
                document
                    .querySelector('[data-desktop]')
                    .dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: d, clientX: 500, clientY: 300 }))
            })
            await page.locator('[data-icon="drop.txt"]').waitFor()
            await start('Media Player')
            const m = win('media-player')
            await m.getByRole('button', { name: 'Night Drive.wav' }).click()
            await page.waitForTimeout(1500)
            await shot('media')
            assert.ok(await m.locator('video').evaluate((v) => !v.paused && v.currentTime > 0.5), 'playing')
            await m.getByRole('button', { name: 'Next', exact: true }).click()
            await page.waitForTimeout(500)
            assert.match(await m.locator('p').textContent(), /Morning/)
            await m.getByRole('button', { name: 'Pause' }).click()
            await m.getByRole('button', { name: 'Play' }).waitFor()
        }
    ],
    [
        'calendar',
        async ({ page, assert, win, shot }) => {
            await page.clock.install({ time: new Date(2026, 5, 10, 8, 59, 0) })
            await page.reload()
            await page.locator('[data-desktop]').waitFor()
            await page.getByRole('button', { name: 'Start', exact: true }).click()
            await page.getByRole('button', { name: 'Calendar', exact: true }).first().click()
            await page.clock.runFor(500)
            const c = win('calendar')
            await c.getByLabel('Event name').fill('Standup')
            await c.getByLabel('Event time').fill('09:00')
            await c.getByRole('button', { name: 'Save' }).click()
            await c.getByRole('button', { name: /Jun 15/ }).click()
            await c.getByLabel('Event name').fill('Holiday')
            await c.getByRole('button', { name: 'Save' }).click()
            await shot('calendar')
            await page.clock.runFor(61000)
            await page.getByRole('status').filter({ hasText: 'Standup' }).waitFor()
            await page
                .getByRole('toolbar', { name: 'Taskbar' })
                .getByRole('button', { name: /Jun 10 2026/ })
                .click()
            await page.clock.runFor(300)
            await page.getByText('9:00 AM: Standup').waitFor()
            await shot('agenda')
            await page.getByRole('button', { name: 'Start', exact: true }).click()
            await page.clock.runFor(300)
            await page.locator('[aria-label="Start menu"]').getByText('Holiday').waitFor()
            await shot('start2')
        }
    ],
    [
        'wordpad',
        async ({ page, assert, win, start, fs, shot, menu }) => {
            await start('WordPad')
            const w = win('wordpad')
            await page.keyboard.type('Title')
            await w.getByLabel('Style').selectOption('h1')
            await page.keyboard.press('Enter')
            await w.getByLabel('Style').selectOption('div')
            await w.getByRole('button', { name: 'Bold' }).click()
            await page.keyboard.type('strong words')
            await w.getByRole('button', { name: 'Bold' }).click()
            await page.keyboard.type(' plain')
            await w.getByRole('button', { name: 'Bullets' }).click()
            await shot('wordpad')
            await page.keyboard.press('Control+s')
            await page.getByLabel('File name').fill('Letter')
            await page.keyboard.press('Enter')
            const saved = (await fs()).find((n) => n.name === 'Letter.doc')
            assert.match(saved.content, /<h1>Title<\/h1>/)
            assert.match(saved.content, /<b>strong words<\/b>(&nbsp;| )plain/)
            await w.getByRole('button', { name: 'Close', exact: true }).click()
            await w.waitFor({ state: 'detached' })
            const evil =
                '<p style="background-image:url(https://evil.test/x);color:red">hi<img src=x onerror="window.hacked=1"><script>window.hacked=1</script><svg onload="window.hacked=1"></svg><a href="javascript:window.hacked=1" onclick="window.hacked=1">link</a></p>'
            await page.evaluate((e) => {
                const d = new DataTransfer()
                d.items.add(new File([e], 'evil.doc', { type: 'application/msword' }))
                document
                    .querySelector('[data-desktop]')
                    .dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: d, clientX: 500, clientY: 300 }))
            }, evil)
            await page.locator('[data-icon="evil.doc"]').dblclick()
            await w.getByText('hi').waitFor()
            await page.waitForTimeout(400)
            assert.equal(await page.evaluate(() => window.hacked), undefined)
            assert.equal(await w.getByRole('textbox', { name: 'Document' }).innerHTML(), '<p style="color: red;">hilink</p>')
        }
    ],
    [
        'vietnamese typing',
        async ({ page, assert, win, start, shot }) => {
            await page.getByRole('button', { name: 'Input language' }).click()
            await page.getByRole('button', { name: /VIE/ }).last().click()
            await start('Notepad')
            await page.keyboard.type('Tieengs Vieetj raats ddepj, nguwowif')
            const text = win('notepad').locator('textarea')
            assert.equal(await text.inputValue(), 'Tiếng Việt rất đẹp, người')
            await page.keyboard.press('Control+s')
            await page.getByLabel('File name').fill('')
            await page.keyboard.type('Thuw')
            assert.equal(await page.getByLabel('File name').inputValue(), 'Thư')
            await page.keyboard.press('Escape')
            await start('WordPad')
            await page.keyboard.type('Xin chaof cacs banj')
            assert.equal(await win('wordpad').getByRole('textbox', { name: 'Document' }).innerText(), 'Xin chào các bạn')
            await shot('vietnamese')
        }
    ],
    [
        'account, auto-hide and screen saver',
        async ({ page, assert, win, start, shot }) => {
            await page.clock.install({ time: new Date(2026, 5, 1, 9, 0, 0) })
            await page.reload()
            await page.clock.runFor(500)
            await page.getByRole('button', { name: 'Settings', exact: true }).click()
            await page.clock.runFor(600)
            const settings = win('settings')
            await settings.getByRole('button', { name: 'Your info' }).click()
            await settings.getByLabel('Your name').fill('Vu')
            await settings.getByRole('button', { name: 'Save' }).click()
            await settings.getByRole('button', { name: 'Taskbar', exact: true }).click()
            await settings.getByRole('switch', { name: /hide the taskbar/ }).click()
            await page.mouse.move(700, 300)
            await page.waitForTimeout(700)
            const top = async () => (await page.getByRole('toolbar', { name: 'Taskbar' }).boundingBox()).y
            assert.ok((await top()) > 760, 'taskbar hidden')
            await page.mouse.move(700, 767)
            await page.waitForTimeout(500)
            assert.ok((await top()) < 730, 'taskbar shown')
            await settings.locator('[data-title-bar]').dblclick()
            await page.waitForTimeout(400)
            assert.equal((await settings.boundingBox()).height, 768)
            await settings.getByRole('button', { name: 'Lock screen' }).click()
            await settings.getByLabel('Lock screen picture 3').click()
            await settings.getByLabel(/Show stars/).selectOption('1')
            await page.clock.runFor(62000)
            await page.locator('[data-screen-saver]').waitFor()
            await shot('saver')
            await page.keyboard.press('a')
            await page.locator('[data-screen-saver]').waitFor({ state: 'detached' })
            await page.mouse.move(700, 767)
            await page.waitForTimeout(400)
            await page.getByRole('button', { name: 'Start', exact: true }).click()
            await page.getByRole('button', { name: 'Vu', exact: true }).click()
            await page.getByRole('menuitem', { name: 'Lock' }).click()
            await page.getByRole('button', { name: 'Unlock' }).click()
            await page.getByRole('heading', { name: 'Vu' }).waitFor()
            await shot('account')
        }
    ],
    [
        'mobile',
        async ({ page, assert, win, shot }) => {
            await page.waitForTimeout(500)
            await shot('mobile-desktop')
            await page.getByRole('button', { name: 'Start', exact: true }).click()
            await page.waitForTimeout(300)
            await shot('mobile-start')
            await page.locator('[aria-label="Start menu"]').getByRole('button', { name: 'Settings' }).last().click()
            await page.waitForTimeout(500)
            await shot('mobile-settings')
            assert.equal((await box(win('settings'))).width, 390)
        },
        { viewport: { width: 390, height: 780 } }
    ]
]
