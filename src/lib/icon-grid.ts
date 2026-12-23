import type { GridPosition } from './settings'

export interface Grid {
    columns: number
    rows: number
}

const keyOf = ({ column, row }: GridPosition) => `${column}:${row}`
const fits = (position: GridPosition | undefined, grid: Grid) =>
    Boolean(position) && position.column >= 0 && position.row >= 0 && position.column < grid.columns && position.row < grid.rows

export const placeIcons = (ids: string[], saved: Record<string, GridPosition>, grid: Grid): Record<string, GridPosition> => {
    const placed: Record<string, GridPosition> = {}
    const taken = new Set<string>()
    const place = (id: string, position: GridPosition) => {
        placed[id] = position
        taken.add(keyOf(position))
    }
    ids.forEach((id) => {
        if (fits(saved[id], grid) && !taken.has(keyOf(saved[id]))) place(id, saved[id])
    })
    let cursor = 0
    ids.filter((id) => !placed[id]).forEach((id) => {
        let position: GridPosition
        do {
            position = { column: Math.floor(cursor / grid.rows), row: cursor % grid.rows }
            cursor++
        } while (taken.has(keyOf(position)))
        place(id, position)
    })
    return placed
}

export const moveIcons = (
    placed: Record<string, GridPosition>,
    ids: string[],
    anchorId: string,
    target: GridPosition,
    grid: Grid
): Record<string, GridPosition> => {
    const anchor = placed[anchorId] ?? target
    const moving = new Set(ids)
    const next = Object.fromEntries(Object.entries(placed).filter(([id]) => !moving.has(id)))
    const taken = new Set(Object.values(next).map(keyOf))
    ids.forEach((id) => {
        const from = placed[id] ?? target
        const wanted = { column: target.column + from.column - anchor.column, row: target.row + from.row - anchor.row }
        const free = fits(wanted, grid) && !taken.has(keyOf(wanted)) ? wanted : nearestFree(wanted, taken, grid)
        if (!free) return
        next[id] = free
        taken.add(keyOf(free))
    })
    return next
}

const nearestFree = (wanted: GridPosition, taken: Set<string>, grid: Grid): GridPosition | null => {
    let best: GridPosition | null = null
    let bestDistance = Infinity
    for (let column = 0; column < grid.columns; column++) {
        for (let row = 0; row < grid.rows; row++) {
            const distance = (column - wanted.column) ** 2 + (row - wanted.row) ** 2
            if (distance < bestDistance && !taken.has(keyOf({ column, row }))) {
                best = { column, row }
                bestDistance = distance
            }
        }
    }
    return best
}
