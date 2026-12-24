export interface Cell {
    mine: boolean
    open: boolean
    flag: boolean
    adjacent: number
}

export interface Level {
    name: string
    rows: number
    columns: number
    mines: number
}

export interface Game {
    level: Level
    cells: Cell[]
    status: 'ready' | 'playing' | 'won' | 'lost'
    explodedAt: number | null
}

export const LEVELS: Level[] = [
    { name: 'Beginner', rows: 9, columns: 9, mines: 10 },
    { name: 'Intermediate', rows: 16, columns: 16, mines: 40 },
    { name: 'Expert', rows: 16, columns: 30, mines: 99 }
]

export const newGame = (level: Level): Game => ({
    level,
    cells: Array.from({ length: level.rows * level.columns }, () => ({ mine: false, open: false, flag: false, adjacent: 0 })),
    status: 'ready',
    explodedAt: null
})

export const neighbours = ({ rows, columns }: Level, index: number) => {
    const row = Math.floor(index / columns)
    const column = index % columns
    const result: number[] = []
    for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, row + 1); r++) {
        for (let c = Math.max(0, column - 1); c <= Math.min(columns - 1, column + 1); c++) {
            if (r !== row || c !== column) result.push(r * columns + c)
        }
    }
    return result
}

const plantMines = (game: Game, safeIndex: number, random: () => number): Game => {
    const safe = new Set([safeIndex, ...neighbours(game.level, safeIndex)])
    const candidates = game.cells.map((_, index) => index).filter((index) => !safe.has(index))
    for (let i = candidates.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1))
        ;[candidates[i], candidates[j]] = [candidates[j], candidates[i]]
    }
    const mines = new Set(candidates.slice(0, game.level.mines))
    return {
        ...game,
        status: 'playing',
        cells: game.cells.map((cell, index) => ({
            ...cell,
            mine: mines.has(index),
            adjacent: neighbours(game.level, index).filter((n) => mines.has(n)).length
        }))
    }
}

const openAll = (game: Game, start: number[]): Game => {
    const cells = game.cells.slice()
    const queue = [...start]
    while (queue.length) {
        const index = queue.pop()
        const cell = cells[index]
        if (cell.open || cell.flag) continue
        if (cell.mine) {
            return {
                ...game,
                status: 'lost',
                explodedAt: index,
                cells: cells.map((c) => (c.mine && !c.flag ? { ...c, open: true } : c))
            }
        }
        cells[index] = { ...cell, open: true }
        if (cell.adjacent === 0) queue.push(...neighbours(game.level, index))
    }
    const won = cells.every((cell) => cell.mine || cell.open)
    return { ...game, status: won ? 'won' : 'playing', cells: won ? cells.map((c) => (c.mine ? { ...c, flag: true } : c)) : cells }
}

const isOver = (game: Game) => game.status === 'won' || game.status === 'lost'

export const reveal = (game: Game, index: number, random: () => number = Math.random): Game => {
    if (isOver(game) || game.cells[index].flag) return game
    const planted = game.status === 'ready' ? plantMines(game, index, random) : game
    const cell = planted.cells[index]
    if (!cell.open) return openAll(planted, [index])
    const around = neighbours(planted.level, index)
    const flagged = around.filter((n) => planted.cells[n].flag).length
    return cell.adjacent > 0 && flagged === cell.adjacent ? openAll(planted, around) : planted
}

export const toggleFlag = (game: Game, index: number): Game => {
    if (isOver(game) || game.cells[index].open) return game
    return { ...game, cells: game.cells.map((cell, i) => (i === index ? { ...cell, flag: !cell.flag } : cell)) }
}

export const minesLeft = (game: Game) => game.level.mines - game.cells.filter((cell) => cell.flag).length
