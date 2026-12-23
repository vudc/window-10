import { KeyboardEvent, PointerEvent, ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import Glyph from '../../components/glyph'
import { asset } from '../../lib/asset'
import { createNode, FsNode, isImage, newId, PICTURES, writeFile } from '../../lib/file-system'
import { floodFill } from '../../lib/flood-fill'
import { AppProps } from '../../system/apps'
import { useFiles } from '../../system/files-context'
import { useSettings } from '../../system/settings-context'
import { useShell } from '../../system/shell-context'
import { useFileActions } from '../../system/use-file-actions'
import { useCloseGuard, useRestorePayload, useWindowsApi, useWindowTitle } from '../../system/windows-context'
import FileDialog from '../shared/file-dialog'
import MenuBar from '../shared/menu-bar'
import styles from './paint.module.scss'

type Tool = 'pencil' | 'brush' | 'eraser' | 'fill' | 'picker' | 'line' | 'rectangle' | 'ellipse' | 'triangle' | 'text'

interface Point {
    x: number
    y: number
}

const TOOLS: { id: Tool; label: string; icon: ReactNode }[] = [
    { id: 'pencil', label: 'Pencil', icon: <path d="M3 13l1-3.5L11.5 2 14 4.5 6.5 12z" /> },
    { id: 'brush', label: 'Brush', icon: <path d="M14 2L8 9M8 9c-3-.5-3 4-6 4 4 2 7 0 6-4z" /> },
    { id: 'eraser', label: 'Eraser', icon: <path d="M2 10l7-7 5 5-6 6H5zM5.5 6.5l5 5" /> },
    { id: 'fill', label: 'Fill with color', icon: <path d="M7 2l6 6-5.5 5.5-5.5-5.5zM2 8h11M14 10c1.5 2.5 1 4 0 4s-1.5-1.5 0-4z" /> },
    { id: 'picker', label: 'Color picker', icon: <path d="M9 4l3 3M10.5 5.5L14 2M9.5 5.5L3 12l-1 2 2-1 6.5-6.5" /> },
    { id: 'line', label: 'Line', icon: <path d="M2 14L14 2" /> },
    { id: 'rectangle', label: 'Rectangle', icon: <path d="M2 3.5h12v9H2z" /> },
    { id: 'ellipse', label: 'Ellipse', icon: <ellipse cx="8" cy="8" rx="6" ry="4.5" /> },
    { id: 'triangle', label: 'Triangle', icon: <path d="M8 2.5l6 11H2z" /> },
    { id: 'text', label: 'Text', icon: <path d="M3 4V2.5h10V4M8 2.5v11M6 13.5h4" /> }
]
const PALETTE = [
    ['#000000', '#7f7f7f', '#880015', '#ed1c24', '#ff7f27', '#fff200', '#22b14c', '#00a2e8', '#3f48cc', '#a349a4'],
    ['#ffffff', '#c3c3c3', '#b97a57', '#ffaec9', '#ffc90e', '#efe4b0', '#b5e61d', '#99d9ea', '#7092be', '#c8bfe7']
].flat()
const SIZES = [1, 3, 5, 8, 14, 24]
const SHAPES: Tool[] = ['line', 'rectangle', 'ellipse', 'triangle']
const CANVAS = { width: 960, height: 540 }
const MAX_IMAGE = 1600
const UNDO_LIMIT = 25

const rgbOf = (hex: string) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16)) as [number, number, number]
const isRaster = (node: FsNode) => isImage(node) && node.content.startsWith('data:image/png')

const Paint = ({ windowId, payload }: AppProps) => {
    const { fs, current, apply } = useFiles()
    const { change } = useSettings()
    const { ask } = useShell()
    const { requestClose } = useWindowsApi()
    const { attempt } = useFileActions()
    const canvas = useRef<HTMLCanvasElement>(null)
    const stroke = useRef<{ start: Point; last: Point; color: string; before: ImageData } | null>(null)
    const past = useRef<ImageData[]>([])
    const future = useRef<ImageData[]>([])
    const afterSave = useRef<(saved: boolean) => void>(null)
    const [, refresh] = useState(0)
    const [tool, setTool] = useState<Tool>('brush')
    const [size, setSize] = useState(5)
    const [primary, setPrimary] = useState('#000000')
    const [secondary, setSecondary] = useState('#ffffff')
    const [fileId, setFileId] = useState<string | null>(null)
    const [suggested, setSuggested] = useState('Untitled.png')
    const [dirty, setDirty] = useState(false)
    const [dialog, setDialog] = useState<'open' | 'save' | null>(null)
    const [pointer, setPointer] = useState<Point | null>(null)
    const [dimensions, setDimensions] = useState(CANVAS)

    const file = fs[fileId]
    useWindowTitle(windowId, `${dirty ? '*' : ''}${file?.name ?? suggested.replace(/\.png$/, '')} - Paint`)
    useRestorePayload(windowId, fileId ? { nodeId: fileId } : {})

    const context = () => canvas.current.getContext('2d', { willReadFrequently: true })
    const snapshot = () => context().getImageData(0, 0, canvas.current.width, canvas.current.height)

    const restore = (image: ImageData) => {
        canvas.current.width = image.width
        canvas.current.height = image.height
        context().putImageData(image, 0, 0)
        setDimensions({ width: image.width, height: image.height })
    }

    const remember = (image: ImageData) => {
        past.current = [...past.current.slice(-UNDO_LIMIT + 1), image]
        future.current = []
        setDirty(true)
    }

    const timeTravel = (from: typeof past, to: typeof past) => {
        const image = from.current.pop()
        if (!image) return
        to.current.push(snapshot())
        restore(image)
        setDirty(true)
        refresh((value) => value + 1)
    }
    const undo = () => timeTravel(past, future)
    const redo = () => timeTravel(future, past)

    const blank = useCallback((width: number, height: number) => {
        canvas.current.width = width
        canvas.current.height = height
        const target = canvas.current.getContext('2d', { willReadFrequently: true })
        target.fillStyle = '#ffffff'
        target.fillRect(0, 0, width, height)
        setDimensions({ width, height })
        past.current = []
        future.current = []
        setDirty(false)
    }, [])

    const openNode = useCallback(
        (node: FsNode) => {
            const image = new Image()
            image.onload = () => {
                const scale = Math.min(1, MAX_IMAGE / Math.max(image.width, image.height))
                blank(Math.round(image.width * scale), Math.round(image.height * scale))
                canvas.current.getContext('2d').drawImage(image, 0, 0, canvas.current.width, canvas.current.height)
                setFileId(isRaster(node) ? node.id : null)
                setSuggested(node.name.replace(/\.\w+$/, '.png'))
            }
            image.onerror = () => ask({ title: 'Paint', message: `Paint cannot read ${node.name}.`, tone: 'error' })
            image.src = asset(node.content)
        },
        [ask, blank]
    )

    useEffect(() => {
        blank(CANVAS.width, CANVAS.height)
        const node = current()[payload.nodeId]
        if (node) openNode(node)
    }, [blank, current, openNode, payload.nodeId])

    const pointAt = (event: PointerEvent): Point => {
        const bounds = canvas.current.getBoundingClientRect()
        return {
            x: Math.floor(((event.clientX - bounds.left) / bounds.width) * canvas.current.width),
            y: Math.floor(((event.clientY - bounds.top) / bounds.height) * canvas.current.height)
        }
    }

    const setUpStroke = (target: CanvasRenderingContext2D, color: string) => {
        target.strokeStyle = tool === 'eraser' ? secondary : color
        target.lineWidth = tool === 'pencil' ? 1 : tool === 'eraser' ? size * 2 : size
        target.lineCap = 'round'
        target.lineJoin = SHAPES.includes(tool) ? 'miter' : 'round'
    }

    const drawSegment = (from: Point, to: Point, color: string) => {
        const target = context()
        setUpStroke(target, color)
        target.beginPath()
        target.moveTo(from.x + 0.5, from.y + 0.5)
        target.lineTo(to.x + 0.5, to.y + 0.5)
        target.stroke()
    }

    const drawShape = (from: Point, end: Point, color: string, square: boolean) => {
        const target = context()
        setUpStroke(target, color)
        let to = end
        if (square && tool !== 'line') {
            const side = Math.max(Math.abs(end.x - from.x), Math.abs(end.y - from.y))
            to = { x: from.x + side * Math.sign(end.x - from.x || 1), y: from.y + side * Math.sign(end.y - from.y || 1) }
        }
        const [left, top] = [Math.min(from.x, to.x), Math.min(from.y, to.y)]
        const [width, height] = [Math.abs(to.x - from.x), Math.abs(to.y - from.y)]
        target.beginPath()
        if (tool === 'line') {
            target.moveTo(from.x, from.y)
            target.lineTo(to.x, to.y)
        } else if (tool === 'rectangle') {
            target.rect(left, top, width, height)
        } else if (tool === 'ellipse') {
            target.ellipse(left + width / 2, top + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2)
        } else {
            target.moveTo(left + width / 2, top)
            target.lineTo(left + width, top + height)
            target.lineTo(left, top + height)
            target.closePath()
        }
        target.stroke()
    }

    const placeText = (point: Point, color: string) => {
        const text = window.prompt('Text to add:')
        if (!text) return
        remember(snapshot())
        const target = context()
        target.fillStyle = color
        target.font = `${12 + size * 3}px "Segoe UI", sans-serif`
        target.textBaseline = 'top'
        target.fillText(text, point.x, point.y)
    }

    const fillAt = (point: Point, color: string) => {
        const image = snapshot()
        remember(snapshot())
        floodFill(image, point.x, point.y, rgbOf(color))
        context().putImageData(image, 0, 0)
    }

    const pickAt = (point: Point, asSecondary: boolean) => {
        const [r, g, b] = Array.from(context().getImageData(point.x, point.y, 1, 1).data)
        const hex = `#${[r, g, b].map((value) => value.toString(16).padStart(2, '0')).join('')}`
        if (asSecondary) setSecondary(hex)
        else setPrimary(hex)
        setTool('brush')
    }

    const begin = (event: PointerEvent<HTMLCanvasElement>) => {
        if (event.button !== 0 && event.button !== 2) return
        const point = pointAt(event)
        const color = event.button === 2 ? secondary : primary
        if (tool === 'picker') return pickAt(point, event.button === 2)
        if (tool === 'fill') return fillAt(point, color)
        if (tool === 'text') return placeText(point, color)
        event.currentTarget.setPointerCapture(event.pointerId)
        const before = snapshot()
        stroke.current = { start: point, last: point, color, before }
        if (!SHAPES.includes(tool)) drawSegment(point, point, color)
    }

    const move = (event: PointerEvent) => {
        const point = pointAt(event)
        setPointer(point)
        const active = stroke.current
        if (!active) return
        if (SHAPES.includes(tool)) {
            context().putImageData(active.before, 0, 0)
            drawShape(active.start, point, active.color, event.shiftKey)
        } else {
            drawSegment(active.last, point, active.color)
        }
        active.last = point
    }

    const end = () => {
        if (!stroke.current) return
        remember(stroke.current.before)
        stroke.current = null
    }

    const finishSave = (success: boolean) => {
        afterSave.current?.(success)
        afterSave.current = null
    }

    const saveTo = (id: string, write: Parameters<typeof apply>[0]) => {
        const success = attempt(() => apply(write))
        if (success) {
            setFileId(id)
            setDirty(false)
        }
        finishSave(success)
    }

    const save = () => {
        if (!current()[fileId]) return setDialog('save')
        const content = canvas.current.toDataURL('image/png')
        saveTo(fileId, (next) => writeFile(next, fileId, content))
    }

    const saveAs = (folderId: string, name: string, existingId: string | null) => {
        const content = canvas.current.toDataURL('image/png')
        const id = existingId ?? newId()
        setDialog(null)
        saveTo(id, (next) => (existingId ? writeFile(next, id, content) : createNode(next, { id, parentId: folderId, name, type: 'file', content })))
    }

    const confirmDiscard = async () => {
        if (!dirty) return true
        const message = `Do you want to save changes to ${file?.name ?? 'Untitled'}?`
        const answer = await ask({ title: 'Paint', message, tone: 'question', buttons: ['Save', "Don't save", 'Cancel'] })
        if (answer !== 'Save') return answer === "Don't save"
        return new Promise<boolean>((resolve) => {
            afterSave.current = resolve
            save()
        })
    }
    useCloseGuard(windowId, dirty ? confirmDiscard : null)

    const startNew = async () => {
        if (!(await confirmDiscard())) return
        blank(CANVAS.width, CANVAS.height)
        setFileId(null)
        setSuggested('Untitled.png')
    }

    const clearCanvas = () => {
        remember(snapshot())
        const target = context()
        target.fillStyle = '#ffffff'
        target.fillRect(0, 0, canvas.current.width, canvas.current.height)
    }

    const transform = (kind: 'rotate' | 'flip') => {
        const source = document.createElement('canvas')
        const { width, height } = canvas.current
        source.width = width
        source.height = height
        source.getContext('2d').drawImage(canvas.current, 0, 0)
        remember(snapshot())
        if (kind === 'rotate') {
            canvas.current.width = height
            canvas.current.height = width
            setDimensions({ width: height, height: width })
        }
        const target = context()
        target.save()
        if (kind === 'rotate') {
            target.translate(height, 0)
            target.rotate(Math.PI / 2)
        } else {
            target.translate(width, 0)
            target.scale(-1, 1)
        }
        target.drawImage(source, 0, 0)
        target.restore()
    }

    const download = () => {
        const link = document.createElement('a')
        link.download = file?.name ?? suggested
        link.href = canvas.current.toDataURL('image/png')
        link.click()
    }

    const onKeyDown = (event: KeyboardEvent) => {
        if (!event.ctrlKey) return
        const shortcuts: Record<string, () => void> = {
            z: event.shiftKey ? redo : undo,
            y: redo,
            s: () => (event.shiftKey ? setDialog('save') : save()),
            o: () => setDialog('open')
        }
        const run = shortcuts[event.key.toLowerCase()]
        if (!run) return
        event.preventDefault()
        run()
    }

    const menus = [
        {
            label: 'File',
            items: [
                { label: 'New', onSelect: startNew },
                { label: 'Open...', hint: 'Ctrl+O', onSelect: () => setDialog('open') },
                { label: 'Save', hint: 'Ctrl+S', onSelect: save },
                { label: 'Save as...', hint: 'Ctrl+Shift+S', onSelect: () => setDialog('save') },
                { label: 'Download to this device', onSelect: download },
                { separator: true },
                { label: 'Set as desktop background', disabled: !file || dirty, onSelect: () => change({ wallpaper: file.content }) },
                { separator: true },
                { label: 'Exit', onSelect: () => requestClose(windowId) }
            ]
        },
        {
            label: 'Image',
            items: [
                { label: 'Rotate right 90°', onSelect: () => transform('rotate') },
                { label: 'Flip horizontal', onSelect: () => transform('flip') },
                { separator: true },
                { label: 'Clear image', onSelect: clearCanvas }
            ]
        }
    ]

    return (
        <div className={styles.paint} tabIndex={-1} data-autofocus onKeyDown={onKeyDown}>
            <MenuBar groups={menus} />
            <div className={styles.ribbon}>
                <div className={styles.group}>
                    <button className={styles.action} aria-label="Save" title="Save" onClick={save}>
                        <Glyph name="save" />
                    </button>
                    <button className={styles.action} aria-label="Undo" title="Undo" disabled={!past.current.length} onClick={undo}>
                        <Glyph name="back" />
                    </button>
                    <button className={styles.action} aria-label="Redo" title="Redo" disabled={!future.current.length} onClick={redo}>
                        <Glyph name="forward" />
                    </button>
                </div>
                <div className={styles.group}>
                    <div className={styles.tools}>
                        {TOOLS.map(({ id, label, icon }) => (
                            <button key={id} aria-label={label} title={label} aria-pressed={tool === id} onClick={() => setTool(id)}>
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2">
                                    {icon}
                                </svg>
                            </button>
                        ))}
                    </div>
                </div>
                <label className={styles.group}>
                    Size
                    <select
                        value={size}
                        onChange={(event) => setSize(Number(event.target.value))}
                        style={{ background: 'var(--bg)', border: '1px solid var(--line)', padding: 4 }}
                    >
                        {SIZES.map((value) => (
                            <option key={value} value={value}>
                                {value}px
                            </option>
                        ))}
                    </select>
                </label>
                <div className={styles.group}>
                    <span className={styles.current} style={{ background: primary }} title="Color 1 (left button)" />
                    <span className={styles.current} style={{ background: secondary, width: 28, height: 28 }} title="Color 2 (right button)" />
                </div>
                <div className={styles.group} style={{ border: 0 }}>
                    <div className={styles.palette}>
                        {PALETTE.map((color) => (
                            <button
                                key={color}
                                aria-label={`Color ${color}`}
                                style={{ background: color }}
                                onClick={() => setPrimary(color)}
                                onContextMenu={(event) => {
                                    event.preventDefault()
                                    setSecondary(color)
                                }}
                            />
                        ))}
                    </div>
                    <input type="color" aria-label="Custom color" value={primary} onChange={(event) => setPrimary(event.target.value)} />
                </div>
            </div>
            <div className={styles.workspace}>
                <canvas
                    ref={canvas}
                    aria-label="Canvas"
                    onPointerDown={begin}
                    onPointerMove={move}
                    onPointerUp={end}
                    onPointerCancel={end}
                    onPointerLeave={() => setPointer(null)}
                    onContextMenu={(event) => event.preventDefault()}
                />
            </div>
            <div className={styles.status}>
                <span style={{ minWidth: 80 }}>{pointer ? `${pointer.x}, ${pointer.y}px` : ''}</span>
                <span>
                    {dimensions.width} × {dimensions.height}px
                </span>
            </div>
            {dialog && (
                <FileDialog
                    mode={dialog}
                    folderId={file?.parentId ?? PICTURES}
                    fileName={dialog === 'save' ? file?.name ?? suggested : ''}
                    extension="png"
                    accept={isImage}
                    onOpen={async (node) => {
                        setDialog(null)
                        if (await confirmDiscard()) openNode(node)
                    }}
                    onSave={saveAs}
                    onCancel={() => {
                        setDialog(null)
                        finishSave(false)
                    }}
                />
            )}
        </div>
    )
}

export default Paint
