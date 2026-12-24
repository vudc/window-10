import assert from 'node:assert/strict'
import test from 'node:test'
import { createFileSystem, findChild } from '../src/lib/file-system.ts'
import { runCommand } from '../src/lib/terminal.ts'

const session = (...lines) =>
    lines.reduce((state, line) => runCommand(line, state.fs, state.cwd), { fs: createFileSystem(0), cwd: 'user', output: '' })

test('cd walks up and down, with or without a space', () => {
    assert.equal(session('cd Documents').cwd, 'documents')
    assert.equal(session('cd..').cwd, 'users')
    assert.equal(session('cd \\').cwd, 'c')
    assert.match(session('cd nowhere').output, /cannot find the path/)
})

test('echo writes, appends and type reads', () => {
    assert.equal(session('echo one > a.txt', 'echo two >> a.txt', 'type a.txt').output, 'one\ntwo\n')
})

test('mkdir, move, copy and ren work together', () => {
    const { fs } = session('mkdir "My stuff"', 'echo x > a.txt', 'copy a.txt b.txt', 'move a.txt "My stuff"', 'ren b.txt c.txt')
    const folder = findChild(fs, 'user', 'My stuff')
    assert.ok(findChild(fs, folder.id, 'a.txt'))
    assert.ok(findChild(fs, 'user', 'c.txt'))
    assert.equal(findChild(fs, 'user', 'a.txt'), undefined)
})

test('rmdir protects the current, non-empty and system folders', () => {
    assert.match(session('mkdir x', 'cd x', 'rmdir ..\\x').output, /being used/)
    assert.match(session('mkdir x', 'echo a > x\\a.txt', 'rmdir x').output, /not empty/)
    assert.match(session('rmdir /s Documents').output, /system folder/)
    assert.equal(findChild(session('mkdir x', 'echo a > x\\a.txt', 'rmdir /s x').fs, 'user', 'x'), undefined)
})

test('a sibling folder sharing a name prefix can still be removed', () => {
    const state = session('mkdir foo', 'mkdir foobar', 'cd foobar', 'rmdir ..\\foo')
    assert.equal(findChild(state.fs, 'user', 'foo'), undefined)
})

test('unknown commands, including inherited property names, are reported', () => {
    assert.match(session('constructor').output, /not recognized/)
})

test('a redirect sign inside quotes is only text', () => {
    assert.equal(session('echo "1 > 2"').output, '"1 > 2"')
    assert.equal(session('echo "1 > 2" > "my file.txt"', 'type "my file.txt"').output, '"1 > 2"\n')
})
