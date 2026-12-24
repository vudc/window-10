import cn from 'classnames'
import { useEffect, useState } from 'react'
import { Cell, Game, Level, LEVELS, minesLeft, newGame, reveal, toggleFlag } from '../../lib/minesweeper'
import { load, save } from '../../lib/storage'
import { AppProps } from '../../system/apps'
import { useShell } from '../../system/shell-context'
import { useWindowsApi } from '../../system/windows-context'
import MenuBar from '../shared/menu-bar'
import styles from './minesweeper.module.scss'

const NUMBER_COLORS = ['', '#0000ff', '#007b00', '#ff0000', '#00007b', '#7b0000', '#007b7b', '#000', '#7b7b7b']
const FACES: Record<Game['status'], string> = { ready: '🙂', playing: '🙂', won: '😎', lost: '😵' }
const BEST_KEY = 'minesweeper-best'
const FRAME = { width: 66, height: 180 }
const CELL = 26

const counter = (value: number) => (value < 0 ? `-${String(-value).padStart(2, '0')}` : String(Math.min(999, value)).padStart(3, '0'))

const symbolOf = (cell: Cell, lost: boolean) => {
    if (cell.flag) return lost && !cell.mine ? '❌' : '🚩'
    if (!cell.open) return ''
    return cell.mine ? '💣' : cell.adjacent || ''
}

const Minesweeper = ({ windowId }: AppProps) => {
    const { ask } = useShell()
    const { dispatch, requestClose, area } = useWindowsApi()
    const [game, setGame] = useState(() => newGame(LEVELS[0]))
    const [seconds, setSeconds] = useState(0)
    const { level, status, cells } = game

    useEffect(() => {
        if (status !== 'playing') return
        const timer = setInterval(() => setSeconds((value) => value + 1), 1000)
        return () => clearInterval(timer)
    }, [status])

    useEffect(() => {
        if (status !== 'won') return
        const best = load<Record<string, number>>(BEST_KEY) ?? {}
        const isRecord = !(best[level.name] <= seconds)
        if (isRecord) save(BEST_KEY, { ...best, [level.name]: seconds })
        ask({ title: 'Minesweeper', message: `You won in ${seconds} seconds!${isRecord ? '\nThat is your best time yet.' : ''}` })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [status])

    const start = (next: Level) => {
        setSeconds(0)
        setGame(newGame(next))
        if (next === level) return
        const width = Math.min(area.current.width, next.columns * CELL + FRAME.width)
        const height = Math.min(area.current.height, next.rows * CELL + FRAME.height)
        dispatch({
            type: 'set-rect',
            id: windowId,
            rect: { width, height, x: (area.current.width - width) / 2, y: (area.current.height - height) / 2 }
        })
    }

    const showBest = () => {
        const best = load<Record<string, number>>(BEST_KEY) ?? {}
        const lines = LEVELS.map(({ name }) => `${name}:  ${best[name] === undefined ? 'not won yet' : `${best[name]} seconds`}`)
        ask({ title: 'Best Times', message: lines.join('\n') })
    }

    const menus = [
        {
            label: 'Game',
            items: [
                { label: 'New', onSelect: () => start(level) },
                { separator: true },
                ...LEVELS.map((item) => ({ label: item.name, checked: item === level, onSelect: () => start(item) })),
                { separator: true },
                { label: 'Best Times...', onSelect: showBest },
                { label: 'Exit', onSelect: () => requestClose(windowId) }
            ]
        },
        {
            label: 'Help',
            items: [
                {
                    label: 'How to play',
                    onSelect: () =>
                        ask({
                            title: 'How to play',
                            message:
                                'Click a square to open it. Right-click to place a flag.\nNumbers show how many mines touch a square.\nClick an open number with all its flags placed to open the rest around it.'
                        })
                }
            ]
        }
    ]

    return (
        <div className={styles.game}>
            <MenuBar groups={menus} />
            <div className={styles.table} onContextMenu={(event) => event.preventDefault()}>
                <div className={styles.frame}>
                    <div className={styles.panel}>
                        <output aria-label="Mines left">{counter(minesLeft(game))}</output>
                        <button aria-label="New game" onClick={() => start(level)}>
                            {FACES[status]}
                        </button>
                        <output aria-label="Time">{counter(seconds)}</output>
                    </div>
                    <div className={styles.board} style={{ gridTemplateColumns: `repeat(${level.columns}, ${CELL}px)` }}>
                        {cells.map((cell, index) => (
                            <button
                                key={index}
                                data-cell={index}
                                aria-label={`Row ${Math.floor(index / level.columns) + 1}, column ${(index % level.columns) + 1}${
                                    cell.flag ? ', flagged' : cell.open ? `, ${cell.adjacent}` : ''
                                }`}
                                className={cn(styles.cell, { [styles.open]: cell.open, [styles.exploded]: game.explodedAt === index })}
                                style={{ color: NUMBER_COLORS[cell.adjacent] }}
                                onClick={() => setGame(reveal(game, index))}
                                onContextMenu={() => setGame(toggleFlag(game, index))}
                            >
                                {symbolOf(cell, status === 'lost')}
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}

export default Minesweeper
