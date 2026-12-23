import cn from 'classnames'
import { KeyboardEvent, PointerEvent, useEffect, useRef, useState } from 'react'
import {
    autoMove,
    canFinish,
    Card,
    deal,
    draw,
    finishStep,
    isRed,
    isWon,
    move,
    Pile,
    RANKS,
    Solitaire as Game,
    SUITS
} from '../../lib/solitaire'
import { AppProps } from '../../system/apps'
import { useShell } from '../../system/shell-context'
import { useWindowsApi } from '../../system/windows-context'
import MenuBar from '../shared/menu-bar'
import styles from './solitaire.module.scss'

interface Drag {
    from: Pile
    count: number
    startX: number
    startY: number
    dx: number
    dy: number
}

const FACE_DOWN_STEP = 9
const FACE_UP_STEP = 25
const FINISH_STEP_MS = 70
const DRAG_THRESHOLD = 4
const DOUBLE_TAP_MS = 350

const samePile = (a: Pile, b: Pile) => a.area === b.area && (a.area === 'waste' || a.index === (b as typeof a).index)
const pileKey = (pile: Pile) => (pile.area === 'waste' ? 'waste' : `${pile.area}-${pile.index}`)

const parsePile = (key: string): Pile => {
    const [area, index] = key.split('-')
    return area === 'waste' ? { area } : { area: area as 'foundation' | 'tableau', index: Number(index) }
}

const Solitaire = ({ windowId }: AppProps) => {
    const { ask } = useShell()
    const { requestClose } = useWindowsApi()
    const [game, setGame] = useState<Game>(() => deal())
    const [past, setPast] = useState<Game[]>([])
    const [drag, setDrag] = useState<Drag | null>(null)
    const [seconds, setSeconds] = useState(0)
    const [finishing, setFinishing] = useState(false)
    const lastTap = useRef({ key: '', time: 0 })
    const won = isWon(game)
    const started = game.moves > 0

    useEffect(() => {
        if (!started || won) return
        const timer = setInterval(() => setSeconds((value) => value + 1), 1000)
        return () => clearInterval(timer)
    }, [started, won])

    useEffect(() => {
        if (!finishing) return
        if (won) return setFinishing(false)
        const timer = setTimeout(() => setGame(finishStep), FINISH_STEP_MS)
        return () => clearTimeout(timer)
    }, [finishing, game, won])

    const start = () => {
        setGame(deal())
        setPast([])
        setSeconds(0)
        setFinishing(false)
    }

    useEffect(() => {
        if (!won) return
        ask({ title: 'Solitaire', message: `You won in ${game.moves} moves!`, buttons: ['New game', 'Close'] }).then((answer) => {
            if (answer === 'New game') start()
        })
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [won])

    const commit = (next: Game | null) => {
        if (!next || next === game) return
        setPast([...past, game])
        setGame(next)
    }

    const undo = () => {
        if (!past.length || finishing || won) return
        setGame(past[past.length - 1])
        setPast(past.slice(0, -1))
    }

    const beginDrag = (event: PointerEvent<HTMLElement>, from: Pile, count: number) => {
        if (event.button !== 0 || finishing) return
        event.currentTarget.setPointerCapture(event.pointerId)
        setDrag({ from, count, startX: event.clientX, startY: event.clientY, dx: 0, dy: 0 })
    }

    const continueDrag = (event: PointerEvent) =>
        drag && setDrag({ ...drag, dx: event.clientX - drag.startX, dy: event.clientY - drag.startY })

    const endDrag = (event: PointerEvent) => {
        if (!drag) return
        setDrag(null)
        if (Math.hypot(drag.dx, drag.dy) < DRAG_THRESHOLD) {
            const key = `${pileKey(drag.from)}:${drag.count}`
            const isDouble = lastTap.current.key === key && event.timeStamp - lastTap.current.time < DOUBLE_TAP_MS
            lastTap.current = { key, time: event.timeStamp }
            if (isDouble) commit(autoMove(game, drag.from, drag.count))
            return
        }
        const target = document
            .elementsFromPoint(event.clientX, event.clientY)
            .map((element) => element.closest<HTMLElement>('[data-pile]')?.dataset.pile)
            .find((key) => key && key !== pileKey(drag.from))
        if (target) commit(move(game, drag.from, drag.count, parsePile(target)))
    }

    const renderCard = (card: Card, from: Pile, count: number, top: number) => {
        if (!card.up) return <div key={`${card.suit}-${card.rank}`} className={cn(styles.card, styles.back)} style={{ top }} />
        const lifted = drag && samePile(drag.from, from) && count <= drag.count
        return (
            <div
                key={`${card.suit}-${card.rank}`}
                data-card={`${RANKS[card.rank]}${SUITS[card.suit]}`}
                className={cn(styles.card, { [styles.red]: isRed(card), [styles.dragging]: lifted && (drag.dx || drag.dy) })}
                style={{ top, transform: lifted ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined }}
                onPointerDown={(event) => beginDrag(event, from, count)}
                onPointerMove={continueDrag}
                onPointerUp={endDrag}
                onPointerCancel={() => setDrag(null)}
            >
                {RANKS[card.rank]}
                <br />
                {SUITS[card.suit]}
                <span className={styles.big}>{SUITS[card.suit]}</span>
            </div>
        )
    }

    const renderStack = (cards: Card[], pile: Pile) => cards.slice(-2).map((card) => renderCard(card, pile, 1, -2))

    const renderColumn = (cards: Card[], index: number) => {
        let top = -2
        const pile: Pile = { area: 'tableau', index }
        const rendered = cards.map((card, position) => {
            const element = renderCard(card, pile, cards.length - position, top)
            top += card.up ? FACE_UP_STEP : FACE_DOWN_STEP
            return element
        })
        return (
            <div key={index} data-pile={pileKey(pile)} className={cn(styles.pile, styles.column)} style={{ minHeight: top + 130 }}>
                <div className={styles.base} />
                {rendered}
            </div>
        )
    }

    const onKeyDown = (event: KeyboardEvent) => {
        if (event.ctrlKey && event.key.toLowerCase() === 'z') undo()
        else if (event.key === ' ' && !finishing) commit(draw(game))
        else if (event.key === 'F2') start()
        else return
        event.preventDefault()
    }

    const menus = [
        {
            label: 'Game',
            items: [
                { label: 'New Game', hint: 'F2', onSelect: start },
                { label: 'Undo', hint: 'Ctrl+Z', disabled: !past.length || finishing || won, onSelect: undo },
                { label: 'Finish game', disabled: !canFinish(game) || finishing, onSelect: () => setFinishing(true) },
                { separator: true },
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
                                'Build each suit from ace to king in the four top spaces.\nStack columns downward in alternating colors.\nDrag cards to move them, double-click to send one where it fits, and press Space to draw.'
                        })
                }
            ]
        }
    ]

    return (
        <div className={styles.game} tabIndex={-1} data-autofocus onKeyDown={onKeyDown}>
            <MenuBar groups={menus} />
            <div className={styles.felt}>
                <div className={styles.row}>
                    <button
                        className={cn(styles.pile, { [styles.back]: game.stock.length })}
                        aria-label={game.stock.length ? `Draw a card, ${game.stock.length} left` : 'Turn the pile over'}
                        disabled={finishing}
                        onClick={() => commit(draw(game))}
                    >
                        {!game.stock.length && '↻'}
                    </button>
                    <div data-pile="waste" className={styles.pile}>
                        {renderStack(game.waste, { area: 'waste' })}
                    </div>
                    <span />
                    {game.foundations.map((cards, index) => (
                        <div key={index} data-pile={`foundation-${index}`} className={styles.pile}>
                            <span className={styles.symbol}>A</span>
                            {renderStack(cards, { area: 'foundation', index })}
                        </div>
                    ))}
                </div>
                <div className={styles.row}>{game.tableau.map(renderColumn)}</div>
            </div>
            <div className={styles.status}>
                <span>Moves: {game.moves}</span>
                <span>
                    Time: {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
                </span>
            </div>
        </div>
    )
}

export default Solitaire
