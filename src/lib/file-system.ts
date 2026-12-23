export interface FsNode {
    id: string
    name: string
    type: 'folder' | 'file'
    parentId: string | null
    modified: number
    content?: string
    system?: boolean
    restoreTo?: string
}

export type FileSystem = Record<string, FsNode>

export class FsError extends Error {}

export const ROOT = 'root'
export const DRIVE = 'c'
export const HOME = 'user'
export const DESKTOP = 'desktop'
export const DOCUMENTS = 'documents'
export const PICTURES = 'pictures'
export const RECYCLE = 'recycle'
export const LIBRARIES = [DESKTOP, DOCUMENTS, 'downloads', 'music', PICTURES, 'videos']

const FORBIDDEN = /[\\/:*?"<>|]/

let sequence = 0
export const newId = () => `n${Date.now().toString(36)}${(sequence++).toString(36)}${Math.random().toString(36).slice(2, 6)}`

export const createFileSystem = (now: number): FileSystem => {
    const folder = (id: string, name: string, parentId: string | null): FsNode => ({
        id,
        name,
        parentId,
        type: 'folder',
        modified: now,
        system: true
    })
    const file = (id: string, name: string, parentId: string, content: string): FsNode => ({
        id,
        name,
        parentId,
        type: 'file',
        modified: now,
        content
    })
    const nodes = [
        folder(ROOT, 'This PC', null),
        folder(RECYCLE, 'Recycle Bin', null),
        folder(DRIVE, 'Local Disk (C:)', ROOT),
        folder('program-files', 'Program Files', DRIVE),
        folder('windows', 'Windows', DRIVE),
        folder('users', 'Users', DRIVE),
        folder(HOME, 'Guest', 'users'),
        folder(DESKTOP, 'Desktop', HOME),
        folder(DOCUMENTS, 'Documents', HOME),
        folder('downloads', 'Downloads', HOME),
        folder('music', 'Music', HOME),
        folder(PICTURES, 'Pictures', HOME),
        folder('videos', 'Videos', HOME),
        file(
            'welcome',
            'Welcome.txt',
            DESKTOP,
            [
                'Welcome to Windows 10 on the web!',
                '',
                'A few things to try:',
                '  - Drag a window to a screen edge to snap it',
                '  - Right-click the desktop, a file or a taskbar button',
                '  - Draw something in Paint and save it to Pictures',
                '  - Change the wallpaper and accent color in Settings',
                '',
                'Files and settings are saved in this browser only.'
            ].join('\n')
        ),
        file('shopping', 'Shopping list.txt', DOCUMENTS, 'Milk\nEggs\nCoffee\nBread'),
        file('ideas', 'Ideas.txt', DOCUMENTS, 'Write down one good idea every day.'),
        file('pic-windows', 'Windows.jpg', PICTURES, '/assets/images/background.jpg'),
        file('pic-dunes', 'Dunes.svg', PICTURES, '/assets/images/dunes.svg'),
        file('pic-lake', 'Lake.svg', PICTURES, '/assets/images/lake.svg'),
        file('pic-night', 'Night.svg', PICTURES, '/assets/images/night.svg')
    ]
    return Object.fromEntries(nodes.map((node) => [node.id, node]))
}

export const extensionOf = (name: string) => {
    const dot = name.lastIndexOf('.')
    return dot > 0 ? name.slice(dot + 1).toLowerCase() : ''
}

const splitName = (name: string, type: FsNode['type']) => {
    const extension = type === 'file' ? extensionOf(name) : ''
    return extension ? [name.slice(0, -extension.length - 1), name.slice(-extension.length - 1)] : [name, '']
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

export const childrenOf = (fs: FileSystem, parentId: string) =>
    Object.values(fs)
        .filter((node) => node.parentId === parentId)
        .sort((a, b) => (a.type === b.type ? collator.compare(a.name, b.name) : a.type === 'folder' ? -1 : 1))

export const findChild = (fs: FileSystem, parentId: string, name: string) =>
    Object.values(fs).find((node) => node.parentId === parentId && node.name.toLowerCase() === name.toLowerCase())

export const ancestorsOf = (fs: FileSystem, id: string): FsNode[] => {
    const chain: FsNode[] = []
    for (let node = fs[id]; node; node = fs[node.parentId]) chain.unshift(node)
    return chain
}

export const isInside = (fs: FileSystem, id: string, folderId: string) => ancestorsOf(fs, id).some((node) => node.id === folderId)

export const pathOf = (fs: FileSystem, id: string) => {
    if (id === ROOT || id === RECYCLE) return fs[id].name
    const names = ancestorsOf(fs, id).map((node) => (node.id === DRIVE ? 'C:' : node.name))
    const path = names.filter((name) => name !== fs[ROOT].name).join('\\')
    return path === 'C:' ? 'C:\\' : path
}

export const resolvePath = (fs: FileSystem, path: string, cwd: string = DRIVE): FsNode | null => {
    const trimmed = path.trim().replace(/^"|"$/g, '').replace(/\//g, '\\')
    if (trimmed.toLowerCase() === 'this pc') return fs[ROOT]
    if (trimmed.toLowerCase() === 'recycle bin') return fs[RECYCLE]
    const absolute = /^c:/i.test(trimmed) || trimmed.startsWith('\\')
    const parts = trimmed.replace(/^c:/i, '').split('\\').filter(Boolean)
    let node = fs[absolute ? DRIVE : cwd]
    for (const part of parts) {
        if (!node) return null
        if (part === '.') continue
        node = part === '..' ? (node.id === DRIVE ? node : fs[node.parentId]) : node.type === 'folder' ? findChild(fs, node.id, part) : null
    }
    return node ?? null
}

export const uniqueName = (fs: FileSystem, parentId: string, name: string, type: FsNode['type'], ignoreId?: string) => {
    const taken = (candidate: string) => {
        const match = findChild(fs, parentId, candidate)
        return Boolean(match && match.id !== ignoreId)
    }
    if (!taken(name)) return name
    const [base, extension] = splitName(name, type)
    let counter = 2
    while (taken(`${base} (${counter})${extension}`)) counter++
    return `${base} (${counter})${extension}`
}

const assertName = (name: string) => {
    const trimmed = name.trim()
    if (!trimmed || /^\.+$/.test(trimmed)) throw new FsError('You must type a file name.')
    if (FORBIDDEN.test(trimmed)) throw new FsError('A file name can\'t contain any of the following characters: \\ / : * ? " < > |')
    return trimmed
}

const assertFolder = (fs: FileSystem, id: string) => {
    if (fs[id]?.type !== 'folder') throw new FsError('The destination folder no longer exists.')
    if (id === ROOT) throw new FsError('You can\'t put items directly in This PC. Choose a folder instead.')
}

const assertEditable = (fs: FileSystem, id: string) => {
    if (!fs[id]) throw new FsError('This item no longer exists.')
    if (fs[id].system) throw new FsError(`"${fs[id].name}" is a system folder and can't be changed.`)
}

export interface NewNode {
    id: string
    parentId: string
    name: string
    type: FsNode['type']
    content?: string
}

export const createNode = (fs: FileSystem, { id, parentId, name, type, content }: NewNode, now = Date.now()): FileSystem => {
    assertFolder(fs, parentId)
    const node: FsNode = { id, parentId, type, modified: now, name: uniqueName(fs, parentId, assertName(name), type) }
    if (type === 'file') node.content = content ?? ''
    return { ...fs, [id]: node }
}

export const writeFile = (fs: FileSystem, id: string, content: string, now = Date.now()): FileSystem => {
    if (fs[id]?.type !== 'file') throw new FsError('This file no longer exists.')
    return { ...fs, [id]: { ...fs[id], content, modified: now } }
}

export const renameNode = (fs: FileSystem, id: string, name: string): FileSystem => {
    assertEditable(fs, id)
    const nextName = assertName(name)
    const clash = findChild(fs, fs[id].parentId, nextName)
    if (clash && clash.id !== id) throw new FsError(`There is already an item named "${nextName}" in this location.`)
    return { ...fs, [id]: { ...fs[id], name: nextName } }
}

export const moveNode = (fs: FileSystem, id: string, parentId: string): FileSystem => {
    assertEditable(fs, id)
    assertFolder(fs, parentId)
    if (isInside(fs, parentId, id)) throw new FsError('The destination folder is a subfolder of the source folder.')
    const node = fs[id]
    if (node.parentId === parentId) return fs
    if (parentId === RECYCLE) return recycleNode(fs, id)
    const { restoreTo, ...rest } = node
    return { ...fs, [id]: { ...rest, parentId, name: uniqueName(fs, parentId, node.name, node.type) } }
}

export const copyNode = (fs: FileSystem, id: string, parentId: string, now = Date.now()): FileSystem => {
    if (!fs[id]) throw new FsError('This item no longer exists.')
    assertFolder(fs, parentId)
    if (parentId === RECYCLE) throw new FsError('You can\'t copy items to the Recycle Bin.')
    if (isInside(fs, parentId, id)) throw new FsError('The destination folder is a subfolder of the source folder.')
    const next = { ...fs }
    const clone = (source: FsNode, target: string, name: string) => {
        const { system, restoreTo, ...rest } = source
        const cloneId = newId()
        next[cloneId] = { ...rest, id: cloneId, parentId: target, name, modified: now }
        childrenOf(fs, source.id).forEach((child) => clone(child, cloneId, child.name))
    }
    const source = fs[id]
    const [base, extension] = splitName(source.name, source.type)
    const name = source.parentId === parentId ? `${base} - Copy${extension}` : source.name
    clone(source, parentId, uniqueName(fs, parentId, name, source.type))
    return next
}

export const recycleNode = (fs: FileSystem, id: string): FileSystem => {
    assertEditable(fs, id)
    if (isInside(fs, id, RECYCLE)) return purgeNode(fs, id)
    const node = fs[id]
    return { ...fs, [id]: { ...node, parentId: RECYCLE, restoreTo: node.parentId, name: uniqueName(fs, RECYCLE, node.name, node.type) } }
}

export const restoreNode = (fs: FileSystem, id: string): FileSystem => {
    const node = fs[id]
    if (!node || node.parentId !== RECYCLE) throw new FsError('This item is not in the Recycle Bin.')
    const original = fs[node.restoreTo]
    const target = original && !isInside(fs, original.id, RECYCLE) ? original.id : DESKTOP
    return moveNode(fs, id, target)
}

export const purgeNode = (fs: FileSystem, id: string): FileSystem => {
    assertEditable(fs, id)
    return Object.fromEntries(Object.entries(fs).filter(([key]) => !isInside(fs, key, id)))
}

export const emptyRecycleBin = (fs: FileSystem): FileSystem => childrenOf(fs, RECYCLE).reduce((next, node) => purgeNode(next, node.id), fs)

export const searchNodes = (fs: FileSystem, query: string, folderId: string) => {
    const needle = query.trim().toLowerCase()
    if (!needle) return []
    return Object.values(fs)
        .filter((node) => node.id !== folderId && node.name.toLowerCase().includes(needle) && isInside(fs, node.id, folderId))
        .sort((a, b) => collator.compare(a.name, b.name))
}

export const sizeOf = (fs: FileSystem, id: string): number =>
    fs[id].type === 'file' ? (fs[id].content ?? '').length : childrenOf(fs, id).reduce((total, child) => total + sizeOf(fs, child.id), 0)

export const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} bytes`
    const kilobytes = Math.ceil(bytes / 1024)
    return kilobytes < 1024 ? `${kilobytes} KB` : `${(kilobytes / 1024).toFixed(1)} MB`
}

export const isImage = (node: FsNode) =>
    node?.type === 'file' && ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp'].includes(extensionOf(node.name))

export const typeLabel = (node: FsNode) => {
    if (node.id === DRIVE) return 'Local Disk'
    if (node.type === 'folder') return 'File folder'
    const extension = extensionOf(node.name)
    if (extension === 'txt') return 'Text Document'
    return extension ? `${extension.toUpperCase()} File` : 'File'
}
