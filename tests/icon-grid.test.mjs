import assert from 'node:assert/strict'
import test from 'node:test'
import { moveIcons, placeIcons } from '../src/lib/icon-grid.ts'

const grid = { columns: 4, rows: 3 }

test('unsaved icons fill free cells column by column around saved ones', () => {
    const placed = placeIcons(['a', 'b', 'c'], { b: { column: 0, row: 1 } }, grid)
    assert.deepEqual(placed, { a: { column: 0, row: 0 }, b: { column: 0, row: 1 }, c: { column: 0, row: 2 } })
})

test('saved positions outside the screen are replaced', () => {
    assert.deepEqual(placeIcons(['a'], { a: { column: 9, row: 9 } }, grid).a, { column: 0, row: 0 })
})

test('moving onto an occupied cell uses the nearest free one', () => {
    const moved = moveIcons({ a: { column: 0, row: 0 }, b: { column: 2, row: 2 } }, ['a'], 'a', { column: 2, row: 2 }, grid)
    assert.deepEqual(moved.b, { column: 2, row: 2 })
    assert.notDeepEqual(moved.a, moved.b)
})

test('a group keeps its shape when moved', () => {
    const placed = { a: { column: 0, row: 0 }, b: { column: 0, row: 1 } }
    assert.deepEqual(moveIcons(placed, ['a', 'b'], 'a', { column: 3, row: 1 }, grid), {
        a: { column: 3, row: 1 },
        b: { column: 3, row: 2 }
    })
})
