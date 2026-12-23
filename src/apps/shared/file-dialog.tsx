import cn from 'classnames'
import { KeyboardEvent, useState } from 'react'
import { NodeIcon } from '../../components/app-icon'
import Glyph from '../../components/glyph'
import { childrenOf, extensionOf, findChild, FsNode, isInside, pathOf, RECYCLE, ROOT } from '../../lib/file-system'
import { useFiles } from '../../system/files-context'
import { useShell } from '../../system/shell-context'
import styles from './shared.module.scss'

interface FileDialogProps {
    mode: 'open' | 'save'
    folderId: string
    accept: (node: FsNode) => boolean
    fileName?: string
    extension: string
    onOpen?: (node: FsNode) => void
    onSave?: (folderId: string, name: string, existingId: string | null) => void
    onCancel: () => void
}

const FileDialog = ({ mode, folderId, accept, fileName = '', extension, onOpen, onSave, onCancel }: FileDialogProps) => {
    const { fs } = useFiles()
    const { ask } = useShell()
    const [requested, setFolder] = useState(folderId)
    const folder = fs[requested] && !isInside(fs, requested, RECYCLE) ? requested : ROOT
    const [name, setName] = useState(fileName)
    const items = childrenOf(fs, folder).filter((node) => node.type === 'folder' || accept(node))
    const parent = fs[folder].parentId

    const submit = async (chosen = name.trim()) => {
        if (!chosen) return
        const existing = findChild(fs, folder, chosen)
        if (existing?.type === 'folder') {
            setFolder(existing.id)
            setName(fileName)
            return
        }
        if (mode === 'open') {
            if (existing) onOpen(existing)
            else ask({ title: 'Open', message: `${chosen}\nFile not found. Check the file name and try again.`, tone: 'warning' })
            return
        }
        const fullName = extensionOf(chosen) ? chosen : `${chosen}.${extension}`
        const target = findChild(fs, folder, fullName)
        if (target) {
            const message = `${fullName} already exists.\nDo you want to replace it?`
            const answer = await ask({ title: 'Confirm Save As', message, tone: 'warning', buttons: ['Yes', 'No'] })
            if (answer !== 'Yes') return
        }
        onSave(folder, fullName, target?.id ?? null)
    }

    const onKeyDown = (event: KeyboardEvent) => {
        event.stopPropagation()
        if (event.key === 'Escape') onCancel()
    }

    const label = mode === 'open' ? 'Open' : 'Save'
    return (
        <div className={styles.backdrop} onKeyDown={onKeyDown}>
            <form
                className={styles.dialog}
                role="dialog"
                aria-label={mode === 'open' ? 'Open' : 'Save As'}
                onSubmit={(event) => {
                    event.preventDefault()
                    submit()
                }}
            >
                <div className={styles.title}>{mode === 'open' ? 'Open' : 'Save As'}</div>
                <div className={styles.location}>
                    <button type="button" aria-label="Up" disabled={!parent} onClick={() => setFolder(parent)}>
                        <Glyph name="up" size={14} />
                    </button>
                    <span>{pathOf(fs, folder)}</span>
                </div>
                <div className={styles.files}>
                    {items.length === 0 && <p>No items match your search.</p>}
                    {items.map((node) => (
                        <button
                            type="button"
                            key={node.id}
                            className={cn({ [styles.chosen]: node.name === name })}
                            onClick={() => (node.type === 'folder' ? setFolder(node.id) : setName(node.name))}
                            onDoubleClick={() => node.type === 'file' && submit(node.name)}
                        >
                            <NodeIcon node={node} size={18} />
                            {node.name}
                        </button>
                    ))}
                </div>
                <div className={styles.footer}>
                    <input
                        autoFocus
                        aria-label="File name"
                        placeholder="File name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                    />
                    <button className={styles.button} disabled={!name.trim() || (mode === 'save' && folder === ROOT)}>
                        {label}
                    </button>
                    <button type="button" className={styles.button} onClick={onCancel}>
                        Cancel
                    </button>
                </div>
            </form>
        </div>
    )
}

export default FileDialog
