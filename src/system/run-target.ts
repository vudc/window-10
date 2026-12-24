import { FileSystem, HOME, resolvePath } from '../lib/file-system'
import { WindowPayload } from '../lib/window-manager'
import { appById, appForFile, APPS } from './apps'

const ALIASES: Record<string, string> = {
    calc: 'calculator',
    cmd: 'terminal',
    mspaint: 'paint',
    msedge: 'edge',
    write: 'wordpad',
    word: 'wordpad',
    wmplayer: 'media-player',
    explorer: 'explorer',
    winmine: 'minesweeper',
    control: 'settings',
    'ms-settings:': 'settings',
    '.': 'explorer'
}

export const findApp = (text: string) => {
    const key = text
        .trim()
        .toLowerCase()
        .replace(/\.exe$/, '')
    return appById(ALIASES[key] ?? key) ?? APPS.find((app) => app.name.toLowerCase() === key)
}

export const resolveRunTarget = (text: string, fs: FileSystem): { appId: string; payload?: WindowPayload } | null => {
    const app = findApp(text)
    if (app) return { appId: app.id }
    if (/^https?:\/\/|^www\./i.test(text.trim())) return { appId: 'edge', payload: { url: text.trim() } }
    const node = resolvePath(fs, text, HOME)
    if (!node) return null
    return { appId: appForFile(node), payload: node.type === 'folder' ? { folderId: node.id } : { nodeId: node.id } }
}
