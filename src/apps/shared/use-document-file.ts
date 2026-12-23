import { useCallback, useRef, useState } from 'react'
import { createNode, isInside, newId, RECYCLE, writeFile } from '../../lib/file-system'
import { useFiles } from '../../system/files-context'
import { useShell } from '../../system/shell-context'
import { useFileActions } from '../../system/use-file-actions'
import { useCloseGuard, useRestorePayload } from '../../system/windows-context'

interface DocumentOptions {
    windowId: string
    appName: string
    initialId?: string
    dirty: boolean
    read: (fileName: string) => string
    onSaved: (content: string) => void
}

export const useDocumentFile = ({ windowId, appName, initialId, dirty, read, onSaved }: DocumentOptions) => {
    const { fs, current, apply } = useFiles()
    const { ask } = useShell()
    const { attempt } = useFileActions()
    const [fileId, setFileId] = useState<string | null>(initialId ?? null)
    const [dialog, setDialog] = useState<'open' | 'save' | null>(null)
    const afterSave = useRef<(saved: boolean) => void>(null)
    const latest = useRef({ read, onSaved })
    latest.current = { read, onSaved }

    const file = fs[fileId]
    const name = file?.name ?? 'Untitled'
    useRestorePayload(windowId, fileId ? { nodeId: fileId } : {})

    const settle = useCallback((saved: boolean) => {
        afterSave.current?.(saved)
        afterSave.current = null
    }, [])

    const store = useCallback(
        (id: string, fileName: string, write: (content: string) => Parameters<typeof apply>[0]) => {
            const content = latest.current.read(fileName)
            const saved = attempt(() => apply(write(content)))
            if (saved) {
                setFileId(id)
                latest.current.onSaved(content)
            }
            settle(saved)
        },
        [apply, attempt, settle]
    )

    const save = useCallback(() => {
        const target = current()[fileId]
        if (target && !isInside(current(), fileId, RECYCLE))
            store(fileId, target.name, (content) => (next) => writeFile(next, fileId, content))
        else setDialog('save')
    }, [current, fileId, store])

    const saveAs = (parentId: string, fileName: string, existingId: string | null) => {
        const id = existingId ?? newId()
        setDialog(null)
        store(
            id,
            fileName,
            (content) => (next) =>
                existingId ? writeFile(next, id, content) : createNode(next, { id, parentId, name: fileName, type: 'file', content })
        )
    }

    const cancelDialog = () => {
        setDialog(null)
        settle(false)
    }

    const confirmDiscard = useCallback(async () => {
        if (!dirty) return true
        const message = `Do you want to save changes to ${name}?`
        const answer = await ask({ title: appName, message, tone: 'question', buttons: ['Save', "Don't save", 'Cancel'] })
        if (answer !== 'Save') return answer === "Don't save"
        return new Promise<boolean>((resolve) => {
            afterSave.current = resolve
            save()
        })
    }, [appName, ask, dirty, name, save])
    useCloseGuard(windowId, dirty ? confirmDiscard : null)

    const prepareOpen = async (id: string) => {
        setDialog(null)
        return (await confirmDiscard()) ? current()[id] ?? null : null
    }

    return { prepareOpen, file, name, dialog, setDialog, setFileId, save, saveAs, cancelDialog, confirmDiscard }
}
