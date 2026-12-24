const typeInto = async (page, text) => {
    await page.keyboard.type(text)
    await page.waitForTimeout(60)
}

export const regressions = [
    [
        'regression: nested delete keeps the inner file',
        async ({ page, assert, win, start, fs }) => {
            await start('Command Prompt')
            for (const line of ['cd Documents', 'mkdir report', 'echo x > report\\report.txt', 'exit']) {
                await page.keyboard.type(line)
                await page.keyboard.press('Enter')
            }
            await start('File Explorer')
            const explorer = win('explorer')
            await explorer.getByLabel(/^Search/).fill('report')
            await explorer.locator('[data-item="report.txt"]').click()
            await page.keyboard.press('Control+a')
            await page.keyboard.press('Delete')
            await explorer.getByText('No items match').waitFor()
            const nodes = await fs()
            const folder = nodes.find((node) => node.name === 'report')
            assert.equal(folder.parentId, 'recycle')
            assert.equal(nodes.find((node) => node.name === 'report.txt').parentId, folder.id)
        }
    ],
    [
        'regression: keyboard focus stays with the app',
        async ({ page, assert, win, start }) => {
            await start('Notepad')
            const text = win('notepad').locator('textarea')
            await typeInto(page, 'a')
            await win('notepad')
                .locator('[data-title-bar]')
                .click({ position: { x: 200, y: 12 } })
            await typeInto(page, 'b')
            await page.getByRole('button', { name: 'Start', exact: true }).click()
            await page.keyboard.press('Escape')
            await page.waitForTimeout(100)
            await typeInto(page, 'c')
            assert.equal(await text.inputValue(), 'abc')
            await page.getByRole('button', { name: 'Start', exact: true }).click()
            await page.getByRole('button', { name: 'Guest' }).click()
            await page.getByRole('menuitem', { name: 'Lock' }).click()
            await page.getByRole('button', { name: 'Unlock' }).click()
            await page.getByRole('button', { name: 'Sign in' }).click()
            await page.getByRole('button', { name: 'Sign in' }).waitFor({ state: 'detached' })
            await page.waitForTimeout(900)
            await typeInto(page, 'd')
            assert.equal(await text.inputValue(), 'abcd')
        }
    ],
    [
        'regression: reopening the current file keeps the saved text',
        async ({ page, assert, win }) => {
            await page.locator('[data-icon="Welcome.txt"]').dblclick()
            const text = win('notepad').locator('textarea')
            await text.fill('fresh text')
            await page.keyboard.press('Control+o')
            await page.getByLabel('File name').fill('Welcome.txt')
            await page.keyboard.press('Enter')
            await page.getByRole('alertdialog').getByRole('button', { name: 'Save', exact: true }).click()
            await page.waitForTimeout(200)
            assert.equal(await text.inputValue(), 'fresh text')
        }
    ],
    [
        'regression: saving a recycled file asks where to save',
        async ({ page, win }) => {
            await page.locator('[data-icon="Welcome.txt"]').dblclick()
            await win('notepad').locator('textarea').fill('still needed')
            await page.locator('[data-icon="Welcome.txt"]').click()
            await page.keyboard.press('Delete')
            await win('notepad').locator('textarea').click()
            await page.keyboard.press('Control+s')
            await win('notepad').getByRole('dialog', { name: 'Save As' }).waitFor()
        }
    ],
    [
        'regression: save dialog survives its folder being deleted',
        async ({ page, win, start }) => {
            await start('Command Prompt')
            await page.keyboard.type('mkdir Documents\\Foo')
            await page.keyboard.press('Enter')
            await start('Notepad')
            await page.keyboard.press('Control+Shift+S')
            await win('notepad').getByRole('button', { name: 'Foo' }).click()
            await page.locator('[data-taskbar-app=terminal]').click()
            await page.waitForTimeout(250)
            await page.keyboard.type('rmdir Documents\\Foo')
            await page.keyboard.press('Enter')
            await page.waitForTimeout(200)
            await win('notepad').getByRole('dialog', { name: 'Save As' }).getByText('This PC').waitFor()
        }
    ],
    [
        'regression: ctrl+click deselects a desktop icon',
        async ({ page, assert }) => {
            await page.locator('[data-icon="Welcome.txt"]').click()
            await page.locator('[data-icon="This PC"]').click({ modifiers: ['Control'] })
            await page.locator('[data-icon="Welcome.txt"]').click({ modifiers: ['Control'] })
            assert.equal(await page.locator('[data-icon][aria-pressed=true]').count(), 1)
        }
    ],
    [
        'regression: media player switches songs when already open',
        async ({ page, win, start }) => {
            await start('File Explorer')
            const explorer = win('explorer')
            await explorer.getByRole('button', { name: 'Music' }).last().dblclick()
            await explorer.locator('[data-item="Morning Light.wav"]').dblclick()
            await win('media-player').locator('p', { hasText: 'Morning Light' }).waitFor()
            await page.locator('[data-taskbar-app=explorer]').click()
            await page.waitForTimeout(250)
            await explorer.locator('[data-item="Night Drive.wav"]').dblclick()
            await win('media-player').locator('p', { hasText: 'Night Drive' }).waitFor()
        }
    ],
    [
        "regression: two tabs keep each other's notes",
        async ({ page, assert, win, start }) => {
            const other = await page.context().newPage()
            await other.addInitScript(() => sessionStorage.setItem('window-10:signed-in', '1'))
            await other.goto(page.url())
            const addNote = async (tab, text) => {
                await tab.locator('[data-window=sticky-notes]').first().getByRole('button', { name: 'New note' }).click()
                await tab.getByLabel('Note', { exact: true }).last().fill(text)
            }
            await start('Sticky Notes')
            await other.getByRole('button', { name: 'Start', exact: true }).click()
            await other.getByRole('button', { name: 'Sticky Notes' }).first().click()
            await other.locator('[data-window=sticky-notes]').waitFor()
            await addNote(page, 'from A')
            await other.locator('[data-window=sticky-notes]').getByText('from A').waitFor()
            await addNote(other, 'from B')
            const notes = await page.evaluate(() => JSON.parse(localStorage.getItem('window-10:notes')).map((note) => note.text))
            assert.deepEqual(notes.sort(), ['from A', 'from B'])
            assert.equal(await win('sticky-notes').count(), 2)
        }
    ],
    [
        'regression: one file that does not fit does not block the rest',
        async ({ page, assert, fs, menu }) => {
            await page.evaluate(() => {
                const put = IDBObjectStore.prototype.put
                IDBObjectStore.prototype.put = function (value) {
                    const request = put.call(this, value)
                    if (value.name === 'huge.zip') this.transaction.abort()
                    return request
                }
            })
            const desktop = page.locator('[data-desktop]')
            await desktop.click({ button: 'right', position: { x: 700, y: 300 } })
            await page.locator('[role^=menuitem]', { hasText: 'New' }).hover()
            const [chooser] = await Promise.all([page.waitForEvent('filechooser'), menu('Import from this device')])
            await chooser.setFiles([
                { name: 'huge.zip', mimeType: 'application/zip', buffer: Buffer.from([1]) },
                { name: 'small.txt', mimeType: 'text/plain', buffer: Buffer.from('ok') }
            ])
            await page.getByText('Your files are not being saved').waitFor()
            await page.getByRole('button', { name: 'OK' }).click()
            const names = (await fs()).map((node) => node.name)
            assert.ok(names.includes('small.txt'))
            assert.ok(!names.includes('huge.zip'))
        }
    ],
    [
        'regression: the desktop still starts when storage is blocked',
        async ({ page }) => {
            await page.addInitScript(() => {
                const deny = () => {
                    throw new DOMException('denied', 'SecurityError')
                }
                for (const name of ['localStorage', 'sessionStorage', 'indexedDB']) Object.defineProperty(window, name, { get: deny })
            })
            await page.reload()
            await page.getByRole('button', { name: 'Unlock' }).waitFor()
            await page.getByText('This browser blocked storage').waitFor()
        },
        { boot: true }
    ],
    [
        'regression: an alarm can be dismissed on the lock screen',
        async ({ page }) => {
            await page.clock.install({ time: new Date(2026, 5, 1, 6, 59, 50) })
            await page.evaluate(() =>
                localStorage.setItem(
                    'window-10:alarms',
                    JSON.stringify([{ id: 1, label: 'Early', time: '07:00', days: [], enabled: true }])
                )
            )
            await page.reload()
            await page.clock.runFor(1000)
            await page.getByRole('button', { name: 'Start', exact: true }).click()
            await page.getByRole('button', { name: 'Power' }).click()
            await page.getByRole('menuitem', { name: 'Sleep' }).click()
            await page.clock.runFor(12000)
            await page.getByRole('alertdialog').getByRole('button', { name: 'Dismiss' }).click()
        }
    ]
]
