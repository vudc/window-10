import assert from 'node:assert/strict'
import test from 'node:test'
import * as files from '../src/lib/file-system.ts'

const base = files.createFileSystem(0)
const add = (fs, id, parentId, name, type = 'file', content) => files.createNode(fs, { id, parentId, name, type, content }, 1)

test('new items get a unique name, before the extension', () => {
    let fs = add(base, 'a', 'documents', 'Note.txt')
    fs = add(fs, 'b', 'documents', 'note.txt')
    assert.equal(fs.b.name, 'note (2).txt')
})

test('invalid and clashing names are rejected', () => {
    const fs = add(add(base, 'a', 'documents', 'A.txt'), 'b', 'documents', 'B.txt')
    assert.throws(() => files.renameNode(fs, 'a', 'x/y'), files.FsError)
    assert.throws(() => files.renameNode(fs, 'a', '  '), files.FsError)
    assert.throws(() => files.renameNode(fs, 'a', 'b.TXT'), files.FsError)
    assert.equal(files.renameNode(fs, 'a', 'a.txt').a.name, 'a.txt')
})

test('system folders cannot be renamed, moved or deleted', () => {
    assert.throws(() => files.renameNode(base, 'documents', 'x'), files.FsError)
    assert.throws(() => files.moveNode(base, 'documents', 'desktop'), files.FsError)
    assert.throws(() => files.recycleNode(base, 'documents'), files.FsError)
})

test('a folder cannot be moved or copied into itself', () => {
    const fs = add(add(base, 'outer', 'documents', 'Outer', 'folder'), 'inner', 'outer', 'Inner', 'folder')
    assert.throws(() => files.moveNode(fs, 'outer', 'inner'), files.FsError)
    assert.throws(() => files.copyNode(fs, 'outer', 'inner'), files.FsError)
})

test('copying a folder clones its contents', () => {
    const fs = add(add(base, 'outer', 'documents', 'Outer', 'folder'), 'leaf', 'outer', 'leaf.txt', 'file', 'hi')
    const next = files.copyNode(fs, 'outer', 'documents')
    const copy = files.findChild(next, 'documents', 'Outer - Copy')
    const [leaf] = files.childrenOf(next, copy.id)
    assert.equal(leaf.content, 'hi')
    assert.notEqual(leaf.id, 'leaf')
})

test('recycled items return to where they came from', () => {
    const fs = add(base, 'a', 'documents', 'A.txt')
    const recycled = files.recycleNode(fs, 'a')
    assert.equal(recycled.a.parentId, files.RECYCLE)
    const restored = files.restoreNode(recycled, 'a')
    assert.equal(restored.a.parentId, 'documents')
    assert.equal(restored.a.restoreTo, undefined)
})

test('items whose folder is gone are restored to the desktop', () => {
    let fs = add(add(base, 'dir', 'documents', 'Dir', 'folder'), 'a', 'dir', 'A.txt')
    fs = files.purgeNode(files.recycleNode(fs, 'a'), 'dir')
    assert.equal(files.restoreNode(fs, 'a').a.parentId, 'desktop')
})

test('emptying the recycle bin removes nested items', () => {
    let fs = add(add(base, 'dir', 'documents', 'Dir', 'folder'), 'a', 'dir', 'A.txt')
    fs = files.emptyRecycleBin(files.recycleNode(fs, 'dir'))
    assert.equal(fs.dir, undefined)
    assert.equal(fs.a, undefined)
    assert.ok(fs[files.RECYCLE])
})

test('paths round trip and resolve relative segments', () => {
    const path = files.pathOf(base, 'documents')
    assert.equal(path, 'C:\\Users\\Guest\\Documents')
    assert.equal(files.resolvePath(base, path).id, 'documents')
    assert.equal(files.resolvePath(base, '..\\Pictures', 'documents').id, 'pictures')
    assert.equal(files.resolvePath(base, 'c:/users').id, 'users')
    assert.equal(files.resolvePath(base, 'C:\\nope'), null)
})

test('a selection holding a folder and its contents counts the folder once', () => {
    const fs = add(add(base, 'dir', 'documents', 'Report', 'folder'), 'leaf', 'dir', 'report.txt')
    const ids = files.withoutNested(fs, ['dir', 'leaf', 'gone'])
    assert.deepEqual(ids, ['dir'])
    const restored = files.restoreNode(ids.reduce(files.recycleNode, fs), 'dir')
    assert.equal(restored.leaf.parentId, 'dir')
})

test('a restored file gets its own name back', () => {
    let fs = add(add(base, 'a', 'documents', 'same.txt'), 'b', 'music', 'same.txt')
    fs = files.recycleNode(files.recycleNode(fs, 'a'), 'b')
    assert.notEqual(fs.a.name, fs.b.name)
    fs = files.restoreNode(fs, 'b')
    assert.equal(fs.b.name, 'same.txt')
    assert.equal(fs.b.restoreName, undefined)
})
