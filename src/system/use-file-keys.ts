import { KeyboardEvent } from 'react'
import { RECYCLE, ROOT } from '../lib/file-system'
import { useFiles } from './files-context'
import { useFileActions } from './use-file-actions'
import { Selection } from './use-selection'

export const useFileKeys = (
    surface: string,
    folderId: string,
    order: string[],
    { selected, select, setSelected }: Selection,
    stride = 1
) => {
    const { fs, setClipboard, setRenaming } = useFiles()
    const actions = useFileActions(surface)

    const step = (delta: number) => {
        if (!order.length) return
        const from = order.indexOf(selected[selected.length - 1])
        select(order[from < 0 ? 0 : Math.max(0, Math.min(order.length - 1, from + delta))])
    }

    return (event: KeyboardEvent) => {
        if ((event.target as HTMLElement).closest('input, textarea')) return
        const files = selected.filter((id) => fs[id])
        const copyable = files.filter((id) => id !== ROOT && id !== RECYCLE)
        const editable = files.filter((id) => !fs[id].system)
        const withCtrl: Record<string, () => void> = {
            a: () => setSelected(order),
            c: () => copyable.length && setClipboard({ mode: 'copy', ids: copyable }),
            x: () => editable.length && setClipboard({ mode: 'cut', ids: editable }),
            v: () => folderId !== RECYCLE && actions.paste(folderId)
        }
        const plain: Record<string, () => void> = {
            Delete: () => actions.remove(editable, event.shiftKey),
            F2: () => editable.length === 1 && folderId !== RECYCLE && setRenaming({ id: editable[0], surface }),
            Enter: () => files.forEach((id) => folderId !== RECYCLE && actions.open(fs[id])),
            Escape: () => setSelected([]),
            ArrowDown: () => step(stride),
            ArrowUp: () => step(-stride),
            ArrowRight: () => step(1),
            ArrowLeft: () => step(-1)
        }
        if (event.key === 'Enter' && (event.target as HTMLElement).closest('button')) return
        const handler = event.ctrlKey || event.metaKey ? withCtrl[event.key.toLowerCase()] : plain[event.key]
        if (!handler) return
        event.preventDefault()
        handler()
    }
}
