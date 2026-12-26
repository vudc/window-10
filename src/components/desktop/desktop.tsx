import cn from 'classnames'
import { DragEvent, MouseEvent, PointerEvent, useMemo, useRef, useState } from 'react'
import { getDraggedItems, hasDraggedItems, setDraggedItems } from '../../lib/drag-items'
import { childrenOf, DESKTOP, FsNode, RECYCLE, ROOT, sizeOf, typeLabel } from '../../lib/file-system'
import { moveIcons, placeIcons } from '../../lib/icon-grid'
import { ICON_SIZES, IconSize, SortKey } from '../../lib/settings'
import { appById } from '../../system/apps'
import { useFiles } from '../../system/files-context'
import { useSettings } from '../../system/settings-context'
import { MenuItem, useShell } from '../../system/shell-context'
import { useFileActions } from '../../system/use-file-actions'
import { useFileKeys } from '../../system/use-file-keys'
import { useSelection } from '../../system/use-selection'
import { useWindowsApi, useWorkArea } from '../../system/windows-context'
import AppIcon, { NodeIcon } from '../app-icon'
import NameEditor from '../name-editor/name-editor'
import styles from './desktop.module.scss'

interface DesktopItem {
    id: string
    label: string
    node?: FsNode
    appId?: string
}

interface Box {
    left: number
    top: number
    width: number
    height: number
}

const CELLS: Record<IconSize, { width: number; height: number; icon: number }> = {
    small: { width: 76, height: 76, icon: 32 },
    medium: { width: 84, height: 96, icon: 48 },
    large: { width: 124, height: 140, icon: 88 }
}
const PADDING = 6
const SURFACE = 'desktop'
const SHORTCUT_APPS = ['edge', 'vscode']

const Desktop = () => {
    const { fs, clipboard, renaming } = useFiles()
    const { settings, change } = useSettings()
    const { openMenu } = useShell()
    const { launch, dispatch } = useWindowsApi()
    const actions = useFileActions(SURFACE)
    const area = useWorkArea()
    const renamingId = renaming?.surface === SURFACE ? renaming.id : null
    const pressedSelected = useRef(false)
    const marqueeStart = useRef<{ x: number; y: number; base: string[] }>(null)
    const [marquee, setMarquee] = useState<Box | null>(null)
    const [dropTarget, setDropTarget] = useState<string | null>(null)

    const cell = CELLS[settings.iconSize]
    const grid = {
        columns: Math.max(1, Math.floor((area.width - PADDING) / cell.width)),
        rows: Math.max(1, Math.floor((area.height - PADDING) / cell.height))
    }

    const items = useMemo<DesktopItem[]>(
        () => [
            { id: ROOT, label: 'This PC', node: fs[ROOT] },
            { id: RECYCLE, label: 'Recycle Bin', node: fs[RECYCLE] },
            ...SHORTCUT_APPS.map((appId) => ({ id: `app:${appId}`, label: appById(appId).name, appId })),
            ...childrenOf(fs, DESKTOP).map((node) => ({ id: node.id, label: node.name, node }))
        ],
        [fs]
    )
    const positions = placeIcons(
        items.map((item) => item.id),
        settings.iconPositions,
        grid
    )
    const order = useMemo(() => {
        const rank = (id: string) => positions[id].column * grid.rows + positions[id].row
        return items.map((item) => item.id).sort((a, b) => rank(a) - rank(b))
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [items, settings.iconPositions, grid.columns, grid.rows])
    const selection = useSelection(order)
    const { selected, select, setSelected } = selection
    const onFileKeys = useFileKeys(SURFACE, DESKTOP, order, selection)

    const openItem = (item: DesktopItem) => (item.appId ? launch(item.appId) : actions.open(item.node))

    const boxOf = (id: string): Box => ({
        left: PADDING + positions[id].column * cell.width,
        top: PADDING + positions[id].row * cell.height,
        width: cell.width - 4,
        height: cell.height - 4
    })

    const sortBy = (key: SortKey) => {
        const value = (node: FsNode) =>
            ({ name: node.name.toLowerCase(), type: typeLabel(node), modified: -node.modified, size: sizeOf(fs, node.id) }[key])
        const files = childrenOf(fs, DESKTOP).sort((a, b) => (value(a) < value(b) ? -1 : value(a) > value(b) ? 1 : 0))
        const sorted = [...items.filter((item) => item.node?.parentId !== DESKTOP).map((item) => item.id), ...files.map((node) => node.id)]
        change({ iconPositions: placeIcons(sorted, {}, grid) })
    }

    const openDesktopMenu = (event: MouseEvent) => {
        event.preventDefault()
        const menu: MenuItem[] = [
            {
                label: 'View',
                items: [
                    ...ICON_SIZES.map((size) => ({
                        label: `${size[0].toUpperCase()}${size.slice(1)} icons`,
                        checked: settings.iconSize === size,
                        onSelect: () => change({ iconSize: size, iconPositions: {} })
                    })),
                    { separator: true },
                    { label: 'Show desktop icons', checked: settings.showIcons, onSelect: () => change({ showIcons: !settings.showIcons }) }
                ]
            },
            {
                label: 'Sort by',
                items: [
                    { label: 'Name', onSelect: () => sortBy('name') },
                    { label: 'Size', onSelect: () => sortBy('size') },
                    { label: 'Item type', onSelect: () => sortBy('type') },
                    { label: 'Date modified', onSelect: () => sortBy('modified') }
                ]
            },
            { separator: true },
            { label: 'Paste', disabled: !clipboard, onSelect: () => actions.paste(DESKTOP) },
            { separator: true },
            { label: 'New', items: actions.newItems(DESKTOP) },
            { separator: true },
            { label: 'Display settings', icon: 'settings', onSelect: () => launch('settings', { section: 'display' }) },
            { label: 'Personalize', icon: 'settings', onSelect: () => launch('settings', { section: 'background' }) }
        ]
        openMenu({ x: event.clientX, y: event.clientY, items: menu })
    }

    const openItemMenu = (event: MouseEvent, item: DesktopItem) => {
        event.preventDefault()
        event.stopPropagation()
        const ids = selected.includes(item.id) ? selected : [item.id]
        if (!selected.includes(item.id)) select(item.id)
        const open = { label: 'Open', bold: true, onSelect: () => openItem(item) }
        const special: Record<string, MenuItem[]> = {
            [ROOT]: [open, { separator: true }, { label: 'Properties', onSelect: () => launch('settings', { section: 'about' }) }],
            [RECYCLE]: [
                open,
                { label: 'Empty Recycle Bin', disabled: !childrenOf(fs, RECYCLE).length, onSelect: actions.emptyBin },
                { separator: true },
                { label: 'Properties', onSelect: () => actions.showProperties(item.node) }
            ]
        }
        const menu = item.appId
            ? [open]
            : special[item.id] ??
              actions.itemMenu(
                  item.node,
                  ids.filter((id) => fs[id] && !fs[id].system)
              )
        openMenu({ x: event.clientX, y: event.clientY, items: menu })
    }

    const startMarquee = (event: PointerEvent<HTMLDivElement>) => {
        if (event.target !== event.currentTarget) return
        dispatch({ type: 'blur' })
        const base = event.ctrlKey ? selected : []
        setSelected(base)
        if (event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        marqueeStart.current = { x: event.clientX, y: event.clientY, base }
    }

    const dragMarquee = (event: PointerEvent) => {
        const start = marqueeStart.current
        if (!start) return
        const box = {
            left: Math.min(start.x, event.clientX),
            top: Math.min(start.y, event.clientY),
            width: Math.abs(event.clientX - start.x),
            height: Math.abs(event.clientY - start.y)
        }
        setMarquee(box)
        const touched = order.filter((id) => {
            const icon = boxOf(id)
            return (
                icon.left < box.left + box.width &&
                icon.left + icon.width > box.left &&
                icon.top < box.top + box.height &&
                icon.top + icon.height > box.top
            )
        })
        setSelected(Array.from(new Set([...start.base, ...touched])))
    }

    const endMarquee = () => {
        marqueeStart.current = null
        setMarquee(null)
    }

    const dropOnDesktop = (event: DragEvent) => {
        event.preventDefault()
        if (event.dataTransfer.files.length) {
            actions.importFiles(Array.from(event.dataTransfer.files), DESKTOP)
            return
        }
        const ids = getDraggedItems(event)
        if (!ids.length) return
        const foreign = ids.filter((id) => fs[id] && !positions[id])
        if (foreign.length && !actions.move(foreign, DESKTOP)) return
        const target = {
            column: Math.min(grid.columns - 1, Math.max(0, Math.floor((event.clientX - PADDING) / cell.width))),
            row: Math.min(grid.rows - 1, Math.max(0, Math.floor((event.clientY - PADDING) / cell.height)))
        }
        change({ iconPositions: moveIcons(positions, ids, ids[0], target, grid) })
        setSelected(ids)
    }

    const isFolder = (item: DesktopItem) => item.node?.type === 'folder' && item.id !== ROOT

    const dropOnItem = (event: DragEvent, item: DesktopItem) => {
        setDropTarget(null)
        const ids = getDraggedItems(event).filter((id) => fs[id] && !fs[id].system)
        if (!isFolder(item) || !ids.length || ids.includes(item.id)) return
        event.preventDefault()
        event.stopPropagation()
        actions.move(ids, item.id)
    }

    const dragItem = (event: DragEvent, item: DesktopItem) => {
        const ids = selected.includes(item.id) ? [item.id, ...selected.filter((id) => id !== item.id)] : [item.id]
        setDraggedItems(event, ids)
        if (!selected.includes(item.id)) select(item.id)
    }

    const onKeyDown = (event: React.KeyboardEvent) => {
        const shortcut = event.key === 'Enter' && items.filter((item) => selected.includes(item.id) && item.appId)
        if (shortcut) shortcut.forEach(openItem)
        onFileKeys(event)
    }

    return (
        <div
            className={styles.desktop}
            data-desktop
            tabIndex={-1}
            onContextMenu={openDesktopMenu}
            onPointerDown={startMarquee}
            onPointerMove={dragMarquee}
            onPointerUp={endMarquee}
            onPointerCancel={endMarquee}
            onDragOver={(event) => hasDraggedItems(event) && event.preventDefault()}
            onDrop={dropOnDesktop}
            onKeyDown={onKeyDown}
        >
            {settings.showIcons &&
                items.map((item) => (
                    <div
                        key={item.id}
                        data-icon={item.label}
                        role="button"
                        aria-label={item.label}
                        aria-pressed={selected.includes(item.id)}
                        tabIndex={-1}
                        draggable={renamingId !== item.id}
                        className={cn(styles.icon, {
                            [styles.selected]: selected.includes(item.id),
                            [styles.target]: dropTarget === item.id,
                            [styles.cut]: clipboard?.mode === 'cut' && clipboard.ids.includes(item.id)
                        })}
                        style={{ ...boxOf(item.id), height: undefined, minHeight: cell.height - 4 }}
                        onPointerDown={(event) => {
                            dispatch({ type: 'blur' })
                            pressedSelected.current = selected.includes(item.id)
                            if (event.button === 0 && !pressedSelected.current) select(item.id, event)
                        }}
                        onClick={(event) => (!event.ctrlKey || pressedSelected.current) && select(item.id, event)}
                        onDoubleClick={() => openItem(item)}
                        onContextMenu={(event) => openItemMenu(event, item)}
                        onDragStart={(event) => dragItem(event, item)}
                        onDragOver={(event) => {
                            if (!isFolder(item) || !hasDraggedItems(event)) return
                            event.preventDefault()
                            setDropTarget(item.id)
                        }}
                        onDragLeave={() => setDropTarget(null)}
                        onDrop={(event) => dropOnItem(event, item)}
                    >
                        {item.appId ? <AppIcon name={item.appId} size={cell.icon} /> : <NodeIcon node={item.node} size={cell.icon} />}
                        {renamingId === item.id ? <NameEditor node={item.node} /> : <span className={styles.label}>{item.label}</span>}
                    </div>
                ))}
            {marquee && <div className={styles.marquee} style={marquee} />}
        </div>
    )
}

export default Desktop
