import assert from 'node:assert/strict'
import test from 'node:test'
import { asset } from '../src/lib/asset.ts'
import { createFileSystem, createNode, sizeOf, writeFile } from '../src/lib/file-system.ts'
import { readImport } from '../src/lib/import-files.ts'

test('text imports stay readable and svg pictures do not become text', async () => {
    assert.equal(await readImport(new File(['a,b'], 'data.csv', { type: 'application/vnd.ms-excel' })), 'a,b')
    await assert.rejects(async () => readImport(new File(['<svg/>'], 'x.svg', { type: 'image/svg+xml' })), /FileReader/)
})

test('only bundled files and inline data are loaded as pictures', () => {
    assert.equal(asset('/assets/images/lake.svg'), '/assets/images/lake.svg')
    assert.match(asset('<svg></svg>'), /^data:image\/svg\+xml,/)
    assert.match(asset('https://example.com/track.gif'), /^data:image\/gif/)
    assert.match(asset('just text'), /^data:image\/gif/)
    assert.match(asset(`data:image/png;base64,${btoa('x'.repeat(60000))}`), /^blob:/)
})

test('sizes count decoded bytes and are refreshed on save', () => {
    let fs = createNode(createFileSystem(0), {
        id: 'a',
        parentId: 'pictures',
        name: 'a.png',
        type: 'file',
        content: `data:image/png;base64,${btoa('x'.repeat(300))}`
    })
    assert.equal(sizeOf(fs, 'a'), 300)
    assert.equal(sizeOf(fs, 'pic-windows'), 238488)
    fs = writeFile(fs, 'pic-windows', 'abc')
    assert.equal(sizeOf(fs, 'pic-windows'), 3)
})
