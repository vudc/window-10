import assert from 'node:assert/strict'
import test from 'node:test'
import { boundsFor, initialWindows, resizeRect, snapTarget, taskViewSlots, windowsReducer } from '../src/lib/window-manager.ts'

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
    assert.deepEqual(restored.windows.map((w) => w.minimized), [true, false])
    assert.equal(restored.activeId, 'b')
})

test('windows open maximized on small screens', () => {
    assert.equal(run(open('a', { area: { width: 400, height: 700 } })).windows[0].mode, 'maximized')
})

test('snap zones tile the work area exactly', () => {
    const rect = { x: 0, y: 0, width: 1, height: 1 }
    const odd = { width: 1281, height: 681 }
    const zones = ['top-left', 'top-right', 'bottom-left', 'bottom-right'].map((zone) => boundsFor(zone, rect, odd))
    assert.equal(zones.reduce((sum, z) => sum + z.width * z.height, 0), odd.width * odd.height)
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
        const boxes = taskViewSlots(sizes, area).map(({ x, y, scale }, i) => ({ x, y, right: x + sizes[i].width * scale, bottom: y + sizes[i].height * scale }))
        boxes.forEach((a, i) => {
            assert.ok(a.x >= 0 && a.y >= 0 && a.right <= area.width && a.bottom <= area.height, `${count} windows`)
            boxes.slice(i + 1).forEach((b) => assert.ok(a.right <= b.x || b.right <= a.x || a.bottom <= b.y || b.bottom <= a.y))
        })
    }
})
