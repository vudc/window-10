export type Suit = 0 | 1 | 2 | 3

export interface Card {
    suit: Suit
    rank: number
    up: boolean
}

export interface Solitaire {
    stock: Card[]
    waste: Card[]
    foundations: Card[][]
    tableau: Card[][]
    moves: number
}

export type Pile = { area: 'waste' } | { area: 'foundation' | 'tableau'; index: number }

export const SUITS = ['♠', '♥', '♣', '♦']
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
export const isRed = (card: Card) => card.suit % 2 === 1

export const deal = (random: () => number = Math.random): Solitaire => {
    const deck: Card[] = Array.from({ length: 52 }, (_, index) => ({ suit: Math.floor(index / 13) as Suit, rank: index % 13, up: false }))
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1))
        ;[deck[i], deck[j]] = [deck[j], deck[i]]
    }
    const tableau = Array.from({ length: 7 }, (_, column) =>
        deck.splice(0, column + 1).map((card, row) => ({ ...card, up: row === column }))
    )
    return { stock: deck, waste: [], foundations: [[], [], [], []], tableau, moves: 0 }
}

export const draw = (game: Solitaire): Solitaire => {
    if (!game.stock.length && !game.waste.length) return game
    if (!game.stock.length) {
        return { ...game, stock: [...game.waste].reverse().map((card) => ({ ...card, up: false })), waste: [], moves: game.moves + 1 }
    }
    const card = game.stock[game.stock.length - 1]
    return { ...game, stock: game.stock.slice(0, -1), waste: [...game.waste, { ...card, up: true }], moves: game.moves + 1 }
}

const cardsIn = (game: Solitaire, pile: Pile) =>
    pile.area === 'waste' ? game.waste : pile.area === 'foundation' ? game.foundations[pile.index] : game.tableau[pile.index]

const withPile = (game: Solitaire, pile: Pile, cards: Card[]): Solitaire => {
    if (pile.area === 'waste') return { ...game, waste: cards }
    const key = pile.area === 'foundation' ? 'foundations' : 'tableau'
    return { ...game, [key]: game[key].map((existing, index) => (index === pile.index ? cards : existing)) }
}

const accepts = (game: Solitaire, moving: Card[], to: Pile) => {
    if (to.area === 'waste') return false
    const target = cardsIn(game, to)
    const top = target[target.length - 1]
    const [first] = moving
    if (to.area === 'foundation') {
        return moving.length === 1 && (top ? top.suit === first.suit && first.rank === top.rank + 1 : first.rank === 0)
    }
    return top ? top.up && isRed(top) !== isRed(first) && first.rank === top.rank - 1 : first.rank === 12
}

export const move = (game: Solitaire, from: Pile, count: number, to: Pile): Solitaire | null => {
    const source = cardsIn(game, from)
    const moving = source.slice(source.length - count)
    const samePile = from.area === to.area && (from.area === 'waste' || from.index === (to as typeof from).index)
    if (count < 1 || moving.length !== count || samePile || moving.some((card) => !card.up)) return null
    if (from.area !== 'tableau' && count > 1) return null
    if (!accepts(game, moving, to)) return null
    const remaining = source.slice(0, source.length - count)
    if (from.area === 'tableau' && remaining.length) {
        remaining[remaining.length - 1] = { ...remaining[remaining.length - 1], up: true }
    }
    const taken = withPile(game, from, remaining)
    return { ...withPile(taken, to, [...cardsIn(taken, to), ...moving]), moves: game.moves + 1 }
}

export const autoMove = (game: Solitaire, from: Pile, count: number): Solitaire | null => {
    const targets: Pile[] = [
        ...[0, 1, 2, 3].map((index) => ({ area: 'foundation' as const, index })),
        ...[0, 1, 2, 3, 4, 5, 6].map((index) => ({ area: 'tableau' as const, index }))
    ]
    for (const to of targets) {
        const next = move(game, from, count, to)
        if (next) return next
    }
    return null
}

export const isWon = (game: Solitaire) => game.foundations.every((pile) => pile.length === 13)

export const canFinish = (game: Solitaire) =>
    !isWon(game) && !game.stock.length && !game.waste.length && game.tableau.every((pile) => pile.every((card) => card.up))

export const finishStep = (game: Solitaire): Solitaire => {
    for (let column = 0; column < 7; column++) {
        for (let index = 0; index < 4; index++) {
            const next = move(game, { area: 'tableau', index: column }, 1, { area: 'foundation', index })
            if (next) return next
        }
    }
    return game
}
