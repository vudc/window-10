import cn from 'classnames'
import { DragEvent, KeyboardEvent, MouseEvent, useLayoutEffect, useMemo, useState } from 'react'
import { NodeIcon } from '../../components/app-icon'
import Glyph from '../../components/glyph'
import NameEditor from '../../components/name-editor/name-editor'
import { getDraggedItems, hasDraggedItems, setDraggedItems } from '../../lib/drag-items'
import {
    ancestorsOf,
    childrenOf,
    DRIVE,
    formatSize,
    FsNode,
    LIBRARIES,
    pathOf,
    RECYCLE,
    resolvePath,
    ROOT,
    searchNodes,
    sizeOf,
    typeLabel
} from '../../lib/file-system'
import { SortKey } from '../../lib/settings'
import { AppProps } from '../../system/apps'
import { useFiles } from '../../system/files-context'
import { MenuItem, useShell } from '../../system/shell-context'
import { useFileActions } from '../../system/use-file-actions'
import { useFileKeys } from '../../system/use-file-keys'
import { useStorageQuota } from '../../system/use-storage-quota'
import { useSelection } from '../../system/use-selection'
import { useRestorePayload, useWindowsApi, useWindowTitle } from '../../system/windows-context'
import styles from './explorer.module.scss'
import Tree from './tree'

type Tab = 'home' | 'view'
type View = 'icons' | 'details'

const COLUMNS: { key: SortKey; label: string }[] = [
    { key: 'name', label: 'Name' },
    { key: 'modified', label: 'Date modified' },
    { key: 'type', label: 'Type' },
    { key: 'size', label: 'Size' }
]

const Explorer = ({ windowId, payload }: AppProps) => {
    const { fs, clipboard, setClipboard, renaming, setRenaming } = useFiles()
    const { openMenu, ask } = useShell()
    const { launch, requestClose } = useWindowsApi()
    const actions = useFileActions(windowId)
    const quota = useStorageQuota()
    const renamingId = renaming?.surface === windowId ? renaming.id : null
    const [history, setHistory] = useState({ stack: [payload.folderId ?? ROOT], index: 0 })
    const [tab, setTab] = useState<Tab>('home')
    const [view, setView] = useState<View>('details')
    const [sort, setSort] = useState<{ key: SortKey; descending: boolean }>({ key: 'name', descending: false })
    const [query, setQuery] = useState('')
    const [editingPath, setEditingPath] = useState(false)
    const [dropTarget, setDropTarget] = useState<string | null>(null)

    const requested = history.stack[history.index]
    const folderId = fs[requested] ? requested : ROOT
    const folder = fs[folderId]
    const inRecycleBin = folderId === RECYCLE
    const isHome = folderId === ROOT && !query
    const writable = folderId !== ROOT && !inRecycleBin && !query

    const items = useMemo(() => {
        const value = (node: FsNode) =>
            ({ name: '', type: typeLabel(node), modified: node.modified, size: node.type === 'file' ? sizeOf(fs, node.id) : 0 }[sort.key])
        const list = query ? searchNodes(fs, query, folderId === ROOT ? DRIVE : folderId) : childrenOf(fs, folderId)
        const sorted = sort.key === 'name' ? list : [...list].sort((a, b) => (value(a) < value(b) ? -1 : value(a) > value(b) ? 1 : 0))
        return sort.descending ? [...sorted].reverse() : sorted
    }, [fs, folderId, query, sort])
    const order = useMemo(() => (isHome ? [] : items.map((node) => node.id)), [items, isHome])
    const selection = useSelection(order)
    const { selected, select, setSelected } = selection
    const onFileKeys = useFileKeys(windowId, folderId, order, selection)
    const editable = selected.filter((id) => !fs[id].system)

    useWindowTitle(windowId, folder.name)
    useRestorePayload(windowId, { folderId })

    useLayoutEffect(() => {
        if (renamingId && order.includes(renamingId)) setSelected([renamingId])
    }, [renamingId, order, setSelected])

    const navigate = (id: string) => {
        setQuery('')
        setSelected([])
        if (id === folderId) return
        setHistory(({ stack, index }) => ({ stack: [...stack.slice(0, index + 1), id], index: index + 1 }))
    }

    const travel = (delta: number) => {
        setQuery('')
        setSelected([])
        setHistory(({ stack, index }) => ({ stack, index: Math.max(0, Math.min(stack.length - 1, index + delta)) }))
    }

    const open = (node: FsNode) => {
        if (inRecycleBin) actions.showProperties(node)
        else if (node.type === 'folder') navigate(node.id)
        else actions.open(node)
    }

    const submitPath = (path: string) => {
        setEditingPath(false)
        const target = resolvePath(fs, path, folderId)
        if (!target)
            ask({ title: 'File Explorer', message: `Windows can't find '${path}'. Check the spelling and try again.`, tone: 'error' })
        else if (target.type === 'folder') navigate(target.id)
        else actions.open(target)
    }

    const dropProps = (id: string) => ({
        onDragOver: (event: DragEvent) => {
            if (!hasDraggedItems(event) || id === ROOT) return
            event.preventDefault()
            event.stopPropagation()
            setDropTarget(id)
        },
        onDragLeave: () => setDropTarget(null),
        onDrop: (event: DragEvent) => {
            event.preventDefault()
            event.stopPropagation()
            setDropTarget(null)
            if (event.dataTransfer.files.length) {
                if (id !== RECYCLE) actions.importFiles(Array.from(event.dataTransfer.files), id)
                return
            }
            const ids = getDraggedItems(event).filter((item) => fs[item] && !fs[item].system && item !== id)
            if (ids.length) actions.move(ids, id)
        }
    })

    const setSortKey = (key: SortKey) => setSort({ key, descending: sort.key === key && !sort.descending })

    const openBackgroundMenu = (event: MouseEvent) => {
        event.preventDefault()
        const menu: MenuItem[] = [
            {
                label: 'View',
                items: [
                    { label: 'Large icons', checked: view === 'icons', onSelect: () => setView('icons') },
                    { label: 'Details', checked: view === 'details', onSelect: () => setView('details') }
                ]
            },
            {
                label: 'Sort by',
                items: COLUMNS.map(({ key, label }) => ({ label, checked: sort.key === key, onSelect: () => setSortKey(key) }))
            },
            { separator: true },
            ...(inRecycleBin
                ? [{ label: 'Empty Recycle Bin', disabled: !items.length, onSelect: actions.emptyBin }]
                : [
                      { label: 'Paste', disabled: !clipboard || !writable, onSelect: () => actions.paste(folderId) },
                      { separator: true },
                      { label: 'New', disabled: !writable, items: writable ? actions.newItems(folderId) : undefined }
                  ]),
            { separator: true },
            { label: 'Properties', onSelect: () => actions.showProperties(folder) }
        ]
        openMenu({ x: event.clientX, y: event.clientY, items: menu })
    }

    const openItemMenu = (event: MouseEvent, node: FsNode) => {
        event.preventDefault()
        event.stopPropagation()
        const ids = selected.includes(node.id) ? selected : [node.id]
        if (!selected.includes(node.id)) select(node.id)
        const menu = actions.itemMenu(node, ids)
        if (node.type === 'folder' && !inRecycleBin) {
            menu[0] = { label: 'Open', bold: true, onSelect: () => navigate(node.id) }
            menu.splice(1, 0, { label: 'Open in new window', onSelect: () => launch('explorer', { folderId: node.id }) })
        }
        openMenu({ x: event.clientX, y: event.clientY, items: menu })
    }

    const openFileMenu = (event: MouseEvent<HTMLElement>) => {
        const { left, bottom } = event.currentTarget.getBoundingClientRect()
        const menu: MenuItem[] = [
            { label: 'Open new window', icon: 'explorer', onSelect: () => launch('explorer', { folderId }) },
            { label: 'Open Command Prompt', icon: 'terminal', disabled: !writable, onSelect: () => launch('terminal', { folderId }) },
            { separator: true },
            { label: 'Close', onSelect: () => requestClose(windowId) }
        ]
        openMenu({ x: left, y: bottom, items: menu })
    }

    const onKeyDown = (event: KeyboardEvent) => {
        const inField = (event.target as HTMLElement).closest('input, button')
        const opensFolder = event.key === 'Enter' && selected.length === 1 && fs[selected[0]].type === 'folder'
        if (!inField && opensFolder && !inRecycleBin) return navigate(selected[0])
        if (!inField && event.key === 'Backspace') return travel(-1)
        if (event.altKey && ['ArrowLeft', 'ArrowRight', 'ArrowUp'].includes(event.key)) {
            event.preventDefault()
            if (event.key === 'ArrowUp') return folder.parentId && navigate(folder.parentId)
            return travel(event.key === 'ArrowLeft' ? -1 : 1)
        }
        onFileKeys(event)
    }

    const itemProps = (node: FsNode) => ({
        'data-item': node.name,
        role: 'option',
        'aria-selected': selected.includes(node.id),
        draggable: renamingId !== node.id && !node.system,
        className: cn(styles.item, {
            [styles.row]: view === 'details',
            [styles.selected]: selected.includes(node.id),
            [styles.target]: dropTarget === node.id,
            [styles.cut]: clipboard?.mode === 'cut' && clipboard.ids.includes(node.id)
        }),
        onClick: (event: MouseEvent) => {
            event.stopPropagation()
            select(node.id, event)
        },
        onDoubleClick: () => open(node),
        onContextMenu: (event: MouseEvent) => openItemMenu(event, node),
        onDragStart: (event: DragEvent) => setDraggedItems(event, selected.includes(node.id) ? editable : [node.id]),
        ...(node.type === 'folder' && !inRecycleBin ? dropProps(node.id) : {})
    })

    const label = (node: FsNode) => (renamingId === node.id ? <NameEditor node={node} /> : <span>{node.name}</span>)

    const usage = sizeOf(fs, DRIVE)
    const ribbon =
        tab === 'view'
            ? [
                  { icon: 'grid', label: 'Large icons', pressed: view === 'icons', run: () => setView('icons') },
                  { icon: 'details', label: 'Details', pressed: view === 'details', run: () => setView('details') }
              ]
            : inRecycleBin
            ? [
                  { icon: 'trash', label: 'Empty Recycle Bin', disabled: !items.length, run: actions.emptyBin },
                  { icon: 'back', label: 'Restore selected', disabled: !selected.length, run: () => actions.restore(selected) }
              ]
            : [
                  { icon: 'copy', label: 'Copy', disabled: !selected.length, run: () => setClipboard({ mode: 'copy', ids: selected }) },
                  { icon: 'cut', label: 'Cut', disabled: !editable.length, run: () => setClipboard({ mode: 'cut', ids: editable }) },
                  { icon: 'paste', label: 'Paste', disabled: !clipboard || !writable, run: () => actions.paste(folderId) },
                  { icon: 'trash', label: 'Delete', disabled: !editable.length, run: () => actions.remove(editable) },
                  {
                      icon: 'brush',
                      label: 'Rename',
                      disabled: editable.length !== 1,
                      run: () => setRenaming({ id: editable[0], surface: windowId })
                  },
                  { icon: 'folder', label: 'New folder', disabled: !writable, run: () => actions.create(folderId, 'folder', 'New folder') },
                  { icon: 'download', label: 'Import', disabled: !writable, run: () => actions.chooseImports(folderId) },
                  { icon: 'info', label: 'Properties', run: () => actions.showProperties(fs[selected[0]] ?? folder) }
              ]

    return (
        <div className={styles.explorer} tabIndex={-1} data-autofocus onKeyDown={onKeyDown}>
            <div className={styles.tabs} role="tablist">
                <button onClick={openFileMenu}>File</button>
                <button role="tab" aria-selected={tab === 'home'} onClick={() => setTab('home')}>
                    {inRecycleBin ? 'Manage' : 'Home'}
                </button>
                <button role="tab" aria-selected={tab === 'view'} onClick={() => setTab('view')}>
                    View
                </button>
            </div>
            <div className={styles.ribbon}>
                {ribbon.map((item) => (
                    <button
                        key={item.label}
                        disabled={'disabled' in item && item.disabled}
                        aria-pressed={'pressed' in item ? item.pressed : undefined}
                        onClick={item.run}
                    >
                        <Glyph name={item.icon} size={20} />
                        {item.label}
                    </button>
                ))}
            </div>
            <div className={styles.navigation}>
                <button aria-label="Back" disabled={history.index === 0} onClick={() => travel(-1)}>
                    <Glyph name="back" />
                </button>
                <button aria-label="Forward" disabled={history.index === history.stack.length - 1} onClick={() => travel(1)}>
                    <Glyph name="forward" />
                </button>
                <button aria-label="Up" disabled={!folder.parentId} onClick={() => navigate(folder.parentId)}>
                    <Glyph name="up" />
                </button>
                <div
                    className={styles.address}
                    data-address
                    onClick={(event) => event.target === event.currentTarget && setEditingPath(true)}
                >
                    {editingPath ? (
                        <input
                            autoFocus
                            aria-label="Address"
                            defaultValue={pathOf(fs, folderId)}
                            onFocus={(event) => event.target.select()}
                            onBlur={() => setEditingPath(false)}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') submitPath(event.currentTarget.value)
                                if (event.key === 'Escape') setEditingPath(false)
                            }}
                        />
                    ) : (
                        <>
                            <NodeIcon node={folder} size={16} />
                            {ancestorsOf(fs, folderId).map((node) => (
                                <span key={node.id} className={styles.crumb}>
                                    <Glyph name="chevronRight" size={8} />
                                    <button onClick={() => navigate(node.id)}>{node.name}</button>
                                </span>
                            ))}
                        </>
                    )}
                </div>
                <input
                    className={styles.search}
                    aria-label={`Search ${folder.name}`}
                    placeholder={`Search ${folder.name}`}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    onKeyDown={(event) => event.key === 'Escape' && setQuery('')}
                />
            </div>
            <div className={styles.main}>
                <Tree folderId={folderId} onNavigate={navigate} dropProps={dropProps} />
                <div
                    className={styles.content}
                    onClick={() => setSelected([])}
                    onContextMenu={openBackgroundMenu}
                    {...(inRecycleBin || writable ? dropProps(folderId) : {})}
                >
                    {isHome && (
                        <>
                            <h2 className={styles.section}>Folders ({LIBRARIES.length})</h2>
                            <div className={styles.places}>
                                {LIBRARIES.map((id) => (
                                    <button
                                        key={id}
                                        className={cn(styles.place, { [styles.target]: dropTarget === id })}
                                        onDoubleClick={() => navigate(id)}
                                        onKeyDown={(event) => event.key === 'Enter' && navigate(id)}
                                        {...dropProps(id)}
                                    >
                                        <NodeIcon node={fs[id]} size={40} />
                                        {fs[id].name}
                                    </button>
                                ))}
                            </div>
                            <h2 className={styles.section}>Devices and drives (1)</h2>
                            <div className={styles.places}>
                                <button
                                    className={styles.place}
                                    onDoubleClick={() => navigate(DRIVE)}
                                    onKeyDown={(event) => event.key === 'Enter' && navigate(DRIVE)}
                                >
                                    <NodeIcon node={fs[DRIVE]} size={44} />
                                    <span>
                                        {fs[DRIVE].name}
                                        <span className={styles.meter} style={{ display: 'block' }}>
                                            <i style={{ width: `${Math.min(100, (usage / quota) * 100)}%` }} />
                                        </span>
                                        <small>
                                            {formatSize(Math.max(0, quota - usage))} free of {formatSize(quota)}
                                        </small>
                                    </span>
                                </button>
                            </div>
                        </>
                    )}
                    {!isHome && items.length === 0 && (
                        <p className={styles.empty}>
                            {query ? 'No items match your search.' : inRecycleBin ? 'The Recycle Bin is empty.' : 'This folder is empty.'}
                        </p>
                    )}
                    {!isHome && items.length > 0 && view === 'icons' && (
                        <div className={styles.icons} role="listbox" aria-multiselectable="true" aria-label={folder.name}>
                            {items.map((node) => (
                                <div key={node.id} {...itemProps(node)}>
                                    <NodeIcon node={node} size={56} />
                                    {label(node)}
                                </div>
                            ))}
                        </div>
                    )}
                    {!isHome && items.length > 0 && view === 'details' && (
                        <>
                            <div className={cn(styles.row, styles.head)}>
                                {COLUMNS.map(({ key, label: heading }) => (
                                    <button key={key} onClick={() => setSortKey(key)}>
                                        {heading} {sort.key === key && (sort.descending ? '▾' : '▴')}
                                    </button>
                                ))}
                            </div>
                            <div role="listbox" aria-multiselectable="true" aria-label={folder.name}>
                                {items.map((node) => (
                                    <div key={node.id} {...itemProps(node)}>
                                        <span>
                                            <NodeIcon node={node} size={16} />
                                            {label(node)}
                                        </span>
                                        <span>
                                            {new Date(node.modified).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' })}
                                        </span>
                                        <span>{typeLabel(node)}</span>
                                        <span>{node.type === 'file' ? formatSize(sizeOf(fs, node.id)) : ''}</span>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>
            <div className={styles.status}>
                <span>{isHome ? LIBRARIES.length + 1 : items.length} items</span>
                {selected.length > 0 && <span>{selected.length} selected</span>}
            </div>
        </div>
    )
}

export default Explorer
