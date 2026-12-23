import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import BootScreen from '../components/lock-screen/boot-screen'
import { readFiles, writeChanges } from '../lib/file-database'
import { createFileSystem, FileSystem } from '../lib/file-system'
import { useShell } from './shell-context'

export interface FileClipboard {
    mode: 'cut' | 'copy'
    ids: string[]
}

export interface Renaming {
    id: string
    surface: string
}

interface FilesApi {
    fs: FileSystem
    current: () => FileSystem
    apply: (operation: (fs: FileSystem) => FileSystem) => void
    clipboard: FileClipboard | null
    setClipboard: (clipboard: FileClipboard | null) => void
    renaming: Renaming | null
    setRenaming: (renaming: Renaming | null) => void
}

const FilesContext = createContext<FilesApi>(null)

const withSystemFolders = (stored: FileSystem | null) => {
    const defaults = createFileSystem(Date.now())
    if (!stored) return defaults
    const systemFolders = Object.fromEntries(Object.entries(defaults).filter(([, node]) => node.system))
    return { ...systemFolders, ...stored }
}

export const FilesProvider = ({ children }: { children: ReactNode }) => {
    const [initial, setInitial] = useState<{ stored: FileSystem; fs: FileSystem; failed: boolean } | null>(null)

    useEffect(() => {
        let cancelled = false
        readFiles()
            .then((stored) => ({ stored: stored ?? {}, fs: withSystemFolders(stored), failed: false }))
            .catch(() => ({ stored: {}, fs: withSystemFolders(null), failed: true }))
            .then((result) => !cancelled && setInitial(result))
        return () => {
            cancelled = true
        }
    }, [])

    return initial ? <LoadedFiles {...initial}>{children}</LoadedFiles> : <BootScreen />
}

interface LoadedFilesProps {
    children: ReactNode
    stored: FileSystem
    fs: FileSystem
    failed: boolean
}

const LoadedFiles = ({ children, stored, fs: initialFs, failed }: LoadedFilesProps) => {
    const { notify } = useShell()
    const [fs, setFs] = useState(initialFs)
    const latest = useRef(fs)
    const persisted = useRef(stored)
    const warned = useRef(false)
    const saving = useRef(false)
    const [clipboard, setClipboard] = useState<FileClipboard | null>(null)
    const [renaming, setRenaming] = useState<Renaming | null>(null)

    const current = useCallback(() => latest.current, [])

    const apply = useCallback((operation: (fs: FileSystem) => FileSystem) => {
        latest.current = operation(latest.current)
        setFs(latest.current)
    }, [])

    const warn = useCallback(
        (body: string) => {
            if (warned.current) return
            warned.current = true
            notify({ appId: 'explorer', title: 'Your files are not being saved', body })
        },
        [notify]
    )

    useEffect(() => {
        if (failed) {
            warn('This browser blocked storage for this page. Files will be lost when you close it.')
            return
        }
        const flush = async () => {
            if (saving.current) return
            saving.current = true
            try {
                while (persisted.current !== latest.current) {
                    const target = latest.current
                    await writeChanges(persisted.current, target)
                    persisted.current = target
                }
                warned.current = false
            } catch {
                warn('The browser has no room left. Delete some large files, or recent changes will be lost.')
            }
            saving.current = false
        }
        flush()
    }, [fs, failed, warn])

    const api = useMemo(
        () => ({ fs, current, apply, clipboard, setClipboard, renaming, setRenaming }),
        [fs, current, apply, clipboard, renaming]
    )
    return <FilesContext.Provider value={api}>{children}</FilesContext.Provider>
}

export const useFiles = () => useContext(FilesContext)
