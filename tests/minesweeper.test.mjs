import assert from 'node:assert/strict'
import test from 'node:test'
import { LEVELS, minesLeft, newGame, reveal, toggleFlag } from '../src/lib/minesweeper.ts'

test('the first click is always safe and opens an area', () => {
    for (const level of LEVELS) {
        for (let i = 0; i < 20; i++) {
            const game = reveal(newGame(level), 0)
            assert.notEqual(game.status, 'lost')
            assert.equal(game.cells.filter((cell) => cell.mine).length, level.mines)
            assert.ok(game.cells.filter((cell) => cell.open).length >= 4)
        }
    }
})

test('opening every safe cell wins', () => {
    let game = reveal(newGame(LEVELS[0]), 40)
    game.cells.forEach((cell, index) => {
        if (!cell.mine && !game.cells[index].open) game = reveal(game, index)
    })
    assert.equal(game.status, 'won')
    assert.equal(minesLeft(game), 0)
})

test('opening a mine loses and shows the mines', () => {
    const game = reveal(newGame(LEVELS[0]), 40)
    const mine = game.cells.findIndex((cell) => cell.mine)
    const lost = reveal(game, mine)
    assert.equal(lost.status, 'lost')
    assert.equal(lost.explodedAt, mine)
    assert.ok(lost.cells.filter((cell) => cell.mine).every((cell) => cell.open))
})

test('flagged cells cannot be opened', () => {
    const game = reveal(newGame(LEVELS[0]), 40)
    const mine = game.cells.findIndex((cell) => cell.mine)
    const flagged = toggleFlag(game, mine)
    assert.equal(reveal(flagged, mine), flagged)
    assert.equal(minesLeft(flagged), LEVELS[0].mines - 1)
})
