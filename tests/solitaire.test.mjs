import assert from 'node:assert/strict'
import test from 'node:test'
import { autoMove, canFinish, deal, draw, finishStep, isWon, move } from '../src/lib/solitaire.ts'

const card = (suit, rank, up = true) => ({ suit, rank, up })
const empty = { stock: [], waste: [], foundations: [[], [], [], []], tableau: [[], [], [], [], [], [], []], moves: 0 }
const column = (index) => ({ area: 'tableau', index })
const foundation = (index) => ({ area: 'foundation', index })
const count = (game) => [game.stock, game.waste, ...game.foundations, ...game.tableau].flat().length

test('dealing uses every card once', () => {
    const game = deal()
    assert.equal(new Set([game.stock, ...game.tableau].flat().map((c) => `${c.suit}-${c.rank}`)).size, 52)
    assert.deepEqual(
        game.tableau.map((pile) => pile.length),
        [1, 2, 3, 4, 5, 6, 7]
    )
    assert.ok(game.tableau.every((pile) => pile.filter((c) => c.up).length === 1 && pile[pile.length - 1].up))
})

test('the stock recycles in the same order', () => {
    const start = deal()
    let game = start
    for (let i = 0; i < 25; i++) game = draw(game)
    assert.deepEqual(game.stock, start.stock)
    assert.equal(count(game), 52)
})

test('columns take descending cards of the other colour, and kings when empty', () => {
    const game = { ...empty, tableau: [[card(1, 5)], [card(0, 4)], [card(3, 4)], [], [card(0, 12)], [], []] }
    assert.ok(move(game, column(1), 1, column(0)))
    assert.equal(move(game, column(2), 1, column(0)), null)
    assert.equal(move(game, column(1), 1, column(3)), null)
    assert.ok(move(game, column(4), 1, column(3)))
})

test('moving cards off a column turns the next one over', () => {
    const game = { ...empty, tableau: [[card(2, 9, false), card(0, 4)], [card(1, 5)], [], [], [], [], []] }
    assert.equal(move(game, column(0), 1, column(1)).tableau[0][0].up, true)
    assert.equal(game.tableau[0][0].up, false)
    assert.equal(move(game, column(0), 2, column(1)), null)
})

test('foundations build one suit from the ace', () => {
    const game = { ...empty, waste: [card(1, 0)], tableau: [[card(1, 1)], [card(0, 1)], [], [], [], [], []] }
    const next = autoMove(game, { area: 'waste' }, 1)
    assert.equal(next.foundations[0].length, 1)
    assert.ok(move(next, column(0), 1, foundation(0)))
    assert.equal(move(next, column(1), 1, foundation(0)), null)
})

test('an open board can be finished automatically', () => {
    const suits = [0, 1, 2, 3].map((suit) => Array.from({ length: 13 }, (_, i) => card(suit, 12 - i)))
    let game = { ...empty, tableau: [...suits, [], [], []] }
    assert.ok(canFinish(game))
    for (let i = 0; i < 52; i++) game = finishStep(game)
    assert.ok(isWon(game))
})
