import assert from 'node:assert/strict'
import test from 'node:test'
import { boundsFor, initialWindows, resizeRect, saveSession, snapTarget, taskViewSlots, windowsReducer } from '../src/lib/window-manager.ts'

const area = { width: 1280, height: 680 }
const open = (id, extra = {}) => ({ type: 'open', id, appId: id, title: id, size: { width: 600, height: 400 }, area, ...extra })
const run = (...actions) => actions.reduce(windowsReducer, initialWindows)

test('opening activates the newest window', () => {
    const state = run(open('a'), open('b'))
    assert.equal(state.activeId, 'b')
    assert.ok(state.windows[1].z > state.windows[0].z)
})

test('singleton apps are focused instead of reopened, even when minimized', () => {
    const state = run(open('a', { singleton: true }), { type: 'minimize', id: 'a' }, open('a', { id: 'a2', singleton: true }))
    assert.equal(state.windows.length, 1)
    assert.equal(state.windows[0].minimized, false)
    assert.equal(state.activeId, 'a')
})

test('closing or minimizing activates the next window down', () => {
    assert.equal(run(open('a'), open('b'), { type: 'close', id: 'b' }).activeId, 'a')
    assert.equal(run(open('a'), open('b'), { type: 'minimize', id: 'b' }).activeId, 'a')
    assert.equal(run(open('a'), { type: 'minimize', id: 'a' }).activeId, null)
})

test('show desktop hides everything and restores only what it hid', () => {
    const hidden = run(open('a'), open('b'), { type: 'minimize', id: 'a' }, { type: 'toggle-desktop' })
    assert.ok(hidden.windows.every((w) => w.minimized))
    const restored = windowsReducer(hidden, { type: 'toggle-desktop' })
    assert.deepEqual(
        restored.windows.map((w) => w.minimized),
        [true, false]
    )
    assert.equal(restored.activeId, 'b')
})

test('windows open maximized on small screens', () => {
    assert.equal(run(open('a', { area: { width: 400, height: 700 } })).windows[0].mode, 'maximized')
})

test('snap zones tile the work area exactly', () => {
    const rect = { x: 0, y: 0, width: 1, height: 1 }
    const odd = { width: 1281, height: 681 }
    const zones = ['top-left', 'top-right', 'bottom-left', 'bottom-right'].map((zone) => boundsFor(zone, rect, odd))
    assert.equal(
        zones.reduce((sum, z) => sum + z.width * z.height, 0),
        odd.width * odd.height
    )
    assert.equal(boundsFor('left', rect, odd).width + boundsFor('right', rect, odd).width, odd.width)
})

test('pointer position picks the snap target', () => {
    assert.equal(snapTarget(0, 300, area), 'left')
    assert.equal(snapTarget(1279, 10, area), 'top-right')
    assert.equal(snapTarget(600, 0, area), 'maximized')
    assert.equal(snapTarget(600, 300, area), null)
})

test('resizing respects the minimum and keeps the opposite edge still', () => {
    const start = { x: 100, y: 100, width: 400, height: 300 }
    const west = resizeRect(start, 'w', 1000, 0, { width: 200, height: 150 })
    assert.equal(west.width, 200)
    assert.equal(west.x + west.width, 500)
    const north = resizeRect(start, 'n', 0, -500, { width: 200, height: 150 })
    assert.equal(north.y, 0)
    assert.equal(north.height, 400)
})

test('task view thumbnails stay on screen and never overlap', () => {
    for (let count = 1; count <= 12; count++) {
        const sizes = Array.from({ length: count }, (_, i) => ({ width: 400 + (i % 3) * 440, height: 300 + (i % 2) * 380 }))
        const boxes = taskViewSlots(sizes, area).map(({ x, y, scale }, i) => ({
            x,
            y,
            right: x + sizes[i].width * scale,
            bottom: y + sizes[i].height * scale
        }))
        boxes.forEach((a, i) => {
            assert.ok(a.x >= 0 && a.y >= 0 && a.right <= area.width && a.bottom <= area.height, `${count} windows`)
            boxes.slice(i + 1).forEach((b) => assert.ok(a.right <= b.x || b.right <= a.x || a.bottom <= b.y || b.bottom <= a.y))
        })
    }
})

test('snapping one half offers the other windows for the opposite half', () => {
    const snapped = run(open('a'), open('b'), { type: 'snap', id: 'b', mode: 'left', assist: true })
    assert.deepEqual(snapped.assist, { zone: 'right', candidates: ['a'] })
    assert.equal(windowsReducer(snapped, { type: 'focus', id: 'a' }).assist, null)
    assert.equal(run(open('a'), { type: 'snap', id: 'a', mode: 'left', assist: true }).assist, null)
})

test('each virtual desktop keeps its own windows', () => {
    const state = run(open('a'), { type: 'add-desktop' }, open('b'))
    assert.deepEqual(
        state.windows.map((w) => w.desktopId),
        [1, 2]
    )
    const back = windowsReducer(state, { type: 'switch-desktop', desktopId: 1 })
    assert.equal(back.activeId, 'a')
    assert.equal(windowsReducer(back, { type: 'focus', id: 'b' }).desktopId, 2)
})

test('closing a virtual desktop moves its windows to its neighbour', () => {
    const state = run(open('a'), { type: 'add-desktop' }, open('b'), { type: 'remove-desktop', desktopId: 2 })
    assert.deepEqual(state.desktops, [1])
    assert.deepEqual(
        state.windows.map((w) => w.desktopId),
        [1, 1]
    )
    assert.equal(windowsReducer(state, { type: 'remove-desktop', desktopId: 1 }), state)
})

test('a saved session comes back with the same stacking and latest payload', () => {
    const state = run(open('a'), open('b'), { type: 'remember', id: 'a', payload: { folderId: 'x' } }, { type: 'focus', id: 'a' })
    const restored = windowsReducer(initialWindows, { type: 'restore-session', session: JSON.parse(JSON.stringify(saveSession(state))) })
    const active = restored.windows.find((w) => w.id === restored.activeId)
    assert.equal(active.appId, 'a')
    assert.deepEqual(active.payload, { folderId: 'x' })
})
