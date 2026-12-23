import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createFileSystem, FileSystem } from '../lib/file-system'
import { load, save } from '../lib/storage'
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

const loadFileSystem = () => {
    const defaults = createFileSystem(Date.now())
    const stored = load<FileSystem>('files')
    if (!stored) return defaults
    const systemFolders = Object.fromEntries(Object.entries(defaults).filter(([, node]) => node.system))
    return { ...systemFolders, ...stored }
}

export const FilesProvider = ({ children }: { children: ReactNode }) => {
    const { notify } = useShell()
    const [fs, setFs] = useState(loadFileSystem)
    const latest = useRef(fs)
    const warned = useRef(false)
    const [clipboard, setClipboard] = useState<FileClipboard | null>(null)
    const [renaming, setRenaming] = useState<Renaming | null>(null)

    const current = useCallback(() => latest.current, [])

    const apply = useCallback((operation: (fs: FileSystem) => FileSystem) => {
        latest.current = operation(latest.current)
        setFs(latest.current)
    }, [])

    useEffect(() => {
        const saved = save('files', fs)
        if (!saved && !warned.current) {
            notify({
                appId: 'explorer',
                title: 'Low disk space',
                body: 'This browser has no room left for your files. Recent changes will be lost when you reload. Delete some large pictures.'
            })
        }
        warned.current = !saved
    }, [fs, notify])

    const api = useMemo(
        () => ({ fs, current, apply, clipboard, setClipboard, renaming, setRenaming }),
        [fs, current, apply, clipboard, renaming]
    )
    return <FilesContext.Provider value={api}>{children}</FilesContext.Provider>
}

export const useFiles = () => useContext(FilesContext)
