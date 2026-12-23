import { useMemo } from 'react'
import {
    childrenOf,
    copyNode,
    createNode,
    emptyRecycleBin,
    formatSize,
    FsError,
    FsNode,
    isImage,
    moveNode,
    newId,
    pathOf,
    purgeNode,
    RECYCLE,
    recycleNode,
    renameNode,
    restoreNode,
    sizeOf,
    typeLabel
} from '../lib/file-system'
import { appForFile } from './apps'
import { useFiles } from './files-context'
import { useSettings } from './settings-context'
import { MenuItem, useShell } from './shell-context'
import { useWindowsApi } from './windows-context'

const plural = (count: number) => (count === 1 ? 'this item' : `these ${count} items`)

export const useFileActions = (surface = '') => {
    const { current, apply, clipboard, setClipboard, setRenaming } = useFiles()
    const { ask } = useShell()
    const { launch } = useWindowsApi()
    const { change } = useSettings()

    return useMemo(() => {
        const attempt = (operation: () => void) => {
            try {
                operation()
                return true
            } catch (error) {
                if (!(error instanceof FsError)) throw error
                ask({ title: 'File Explorer', message: error.message, tone: 'error' })
                return false
            }
        }

        const open = (node: FsNode) => launch(appForFile(node), node.type === 'folder' ? { folderId: node.id } : { nodeId: node.id })

        const create = (parentId: string, type: FsNode['type'], name: string) => {
            const id = newId()
            if (attempt(() => apply((fs) => createNode(fs, { id, parentId, type, name })))) setRenaming({ id, surface })
        }

        const rename = (id: string, name: string) => {
            setRenaming(null)
            if (current()[id] && name !== current()[id].name) attempt(() => apply((fs) => renameNode(fs, id, name)))
        }

        const recycle = (ids: string[]) => attempt(() => apply((fs) => ids.reduce(recycleNode, fs)))

        const purge = async (ids: string[]) => {
            const message = `Are you sure you want to permanently delete ${plural(ids.length)}?`
            const answer = await ask({ title: 'Delete', message, tone: 'warning', buttons: ['Yes', 'No'] })
            if (answer === 'Yes') attempt(() => apply((fs) => ids.reduce(purgeNode, fs)))
        }

        const remove = (ids: string[], permanent = false) => {
            if (!ids.length) return
            const inRecycleBin = ids.some((id) => current()[id]?.parentId === RECYCLE)
            if (permanent || inRecycleBin) purge(ids)
            else recycle(ids)
        }

        const restore = (ids: string[]) => attempt(() => apply((fs) => ids.reduce(restoreNode, fs)))

        const emptyBin = async () => {
            const count = childrenOf(current(), RECYCLE).length
            if (!count) return
            const message = `Are you sure you want to permanently delete ${plural(count)}?`
            const answer = await ask({ title: 'Empty Recycle Bin', message, tone: 'warning', buttons: ['Yes', 'No'] })
            if (answer === 'Yes') apply(emptyRecycleBin)
        }

        const move = (ids: string[], parentId: string) =>
            attempt(() => apply((fs) => ids.filter((id) => fs[id]).reduce((next, id) => moveNode(next, id, parentId), fs)))

        const paste = (parentId: string) => {
            if (!clipboard) return
            const ids = clipboard.ids.filter((id) => current()[id])
            if (clipboard.mode === 'cut') {
                if (move(ids, parentId)) setClipboard(null)
                return
            }
            attempt(() => apply((fs) => ids.reduce((next, id) => copyNode(next, id, parentId), fs)))
        }

        const showProperties = (node: FsNode) => {
            const fs = current()
            const lines = [
                `Type:  ${typeLabel(node)}`,
                `Location:  ${node.parentId ? pathOf(fs, node.parentId) : 'Desktop'}`,
                `Size:  ${formatSize(sizeOf(fs, node.id))}`
            ]
            if (node.type === 'folder') lines.push(`Contains:  ${childrenOf(fs, node.id).length} items`)
            lines.push(`Modified:  ${new Date(node.modified).toLocaleString()}`)
            ask({ title: `${node.name} Properties`, message: lines.join('\n'), tone: 'info' })
        }

        const newItems = (parentId: string): MenuItem[] => [
            { label: 'Folder', icon: 'folder', onSelect: () => create(parentId, 'folder', 'New folder') },
            { label: 'Text Document', icon: 'text-file', onSelect: () => create(parentId, 'file', 'New Text Document.txt') }
        ]

        const itemMenu = (node: FsNode, selection: string[]): MenuItem[] => {
            const ids = selection.includes(node.id) ? selection : [node.id]
            const nodes = ids.map((id) => current()[id]).filter(Boolean)
            const locked = nodes.some((item) => item.system)
            if (node.parentId === RECYCLE) {
                return [
                    { label: 'Restore', bold: true, onSelect: () => restore(ids) },
                    { separator: true },
                    { label: 'Delete', onSelect: () => remove(ids) },
                    { separator: true },
                    { label: 'Properties', onSelect: () => showProperties(node) }
                ]
            }
            const extras: MenuItem[] = isImage(node)
                ? [
                      { label: 'Set as desktop background', onSelect: () => change({ wallpaper: node.content }) },
                      { label: 'Edit with Paint', icon: 'paint', onSelect: () => launch('paint', { nodeId: node.id }) }
                  ]
                : []
            return [
                { label: 'Open', bold: true, onSelect: () => nodes.forEach(open) },
                ...extras,
                { separator: true },
                { label: 'Cut', hint: 'Ctrl+X', disabled: locked, onSelect: () => setClipboard({ mode: 'cut', ids }) },
                { label: 'Copy', hint: 'Ctrl+C', onSelect: () => setClipboard({ mode: 'copy', ids }) },
                ...(node.type === 'folder' ? [{ label: 'Paste', disabled: !clipboard, onSelect: () => paste(node.id) }] : []),
                { separator: true },
                { label: 'Delete', hint: 'Del', disabled: locked, onSelect: () => remove(ids) },
                { label: 'Rename', hint: 'F2', disabled: locked || ids.length > 1, onSelect: () => setRenaming({ id: node.id, surface }) },
                { separator: true },
                { label: 'Properties', onSelect: () => showProperties(node) }
            ]
        }

        return { attempt, open, create, rename, remove, restore, emptyBin, move, paste, showProperties, newItems, itemMenu }
    }, [apply, ask, change, clipboard, current, launch, setClipboard, setRenaming, surface])
}
