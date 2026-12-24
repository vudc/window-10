import assert from 'node:assert/strict'
import test from 'node:test'
import { toUrl } from '../src/lib/address.ts'
import { floodFill } from '../src/lib/flood-fill.ts'

test('addresses become URLs and everything else becomes a search', () => {
    assert.equal(toUrl('example.com/a?b=1'), 'https://example.com/a?b=1')
    assert.equal(toUrl('http://example.com'), 'http://example.com')
    assert.equal(toUrl('localhost:3000'), 'https://localhost:3000')
    assert.equal(toUrl('what is node.js'), 'https://www.bing.com/search?q=what%20is%20node.js')
    assert.equal(toUrl('javascript:alert(1)'), 'https://www.bing.com/search?q=javascript%3Aalert(1)')
})

test('flood fill stays inside its border', () => {
    const rows = ['.....', '.###.', '.#.#.', '.###.', '.....']
    const width = 5
    const data = new Uint8ClampedArray(
        rows
            .join('')
            .split('')
            .flatMap((c) => (c === '#' ? [0, 0, 0, 255] : [255, 255, 255, 255]))
    )
    floodFill({ data, width, height: 5 }, 0, 0, [255, 0, 0])
    const at = (x, y) => Array.from(data.slice((y * width + x) * 4, (y * width + x) * 4 + 3))
    assert.deepEqual(at(4, 4), [255, 0, 0])
    assert.deepEqual(at(1, 1), [0, 0, 0])
    assert.deepEqual(at(2, 2), [255, 255, 255])
})
