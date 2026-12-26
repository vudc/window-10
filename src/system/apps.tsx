import dynamic from 'next/dynamic'
import { ComponentType } from 'react'
import { extensionOf, FsNode, isImage, isMedia } from '../lib/file-system'
import { Size, WindowPayload } from '../lib/window-manager'

export interface AppProps {
    windowId: string
    payload: WindowPayload
}

export interface AppDefinition {
    id: string
    name: string
    component: ComponentType<AppProps>
    size: Size
    minSize?: Size
    singleton?: boolean
    resizable?: boolean
    tile?: 'small' | 'medium' | 'wide'
    keywords?: string
    hidden?: boolean
}

const lazy = (loader: () => Promise<{ default: ComponentType<AppProps> }>) => dynamic<AppProps>(loader, { ssr: false })

const ALL_APPS: AppDefinition[] = [
    {
        id: 'clock',
        name: 'Alarms & Clock',
        component: lazy(() => import('../apps/clock/clock')),
        size: { width: 520, height: 520 },
        minSize: { width: 340, height: 380 },
        singleton: true,
        keywords: 'timer stopwatch world time'
    },
    {
        id: 'calculator',
        name: 'Calculator',
        component: lazy(() => import('../apps/calculator/calculator')),
        size: { width: 322, height: 500 },
        minSize: { width: 280, height: 420 },
        keywords: 'math sum'
    },
    {
        id: 'calendar',
        name: 'Calendar',
        component: lazy(() => import('../apps/calendar/calendar')),
        size: { width: 900, height: 600 },
        minSize: { width: 340, height: 420 },
        singleton: true,
        tile: 'wide',
        keywords: 'event reminder schedule date'
    },
    {
        id: 'terminal',
        name: 'Command Prompt',
        component: lazy(() => import('../apps/terminal/terminal')),
        size: { width: 860, height: 480 },
        keywords: 'cmd console shell'
    },
    {
        id: 'explorer',
        name: 'File Explorer',
        component: lazy(() => import('../apps/explorer/explorer')),
        size: { width: 980, height: 600 },
        minSize: { width: 420, height: 300 },
        tile: 'wide',
        keywords: 'files folder this pc'
    },
    {
        id: 'media-player',
        name: 'Media Player',
        component: lazy(() => import('../apps/media-player/media-player')),
        size: { width: 860, height: 540 },
        minSize: { width: 340, height: 280 },
        singleton: true,
        keywords: 'music audio video song groove movies'
    },
    {
        id: 'edge',
        name: 'Microsoft Edge',
        component: lazy(() => import('../apps/edge/edge')),
        size: { width: 1080, height: 660 },
        minSize: { width: 420, height: 300 },
        keywords: 'browser internet web'
    },
    {
        id: 'minesweeper',
        name: 'Minesweeper',
        component: lazy(() => import('../apps/minesweeper/minesweeper')),
        size: { width: 330, height: 440 },
        minSize: { width: 300, height: 380 },
        keywords: 'game'
    },
    {
        id: 'notepad',
        name: 'Notepad',
        component: lazy(() => import('../apps/notepad/notepad')),
        size: { width: 760, height: 500 },
        keywords: 'text editor'
    },
    {
        id: 'paint',
        name: 'Paint',
        component: lazy(() => import('../apps/paint/paint')),
        size: { width: 1020, height: 640 },
        minSize: { width: 480, height: 360 },
        keywords: 'draw picture'
    },
    {
        id: 'photos',
        name: 'Photos',
        component: lazy(() => import('../apps/photos/photos')),
        size: { width: 900, height: 600 },
        tile: 'wide',
        keywords: 'image picture viewer'
    },
    {
        id: 'settings',
        name: 'Settings',
        component: lazy(() => import('../apps/settings/settings')),
        size: { width: 1000, height: 640 },
        minSize: { width: 420, height: 360 },
        singleton: true,
        keywords: 'control panel personalization wallpaper'
    },
    {
        id: 'solitaire',
        name: 'Solitaire',
        component: lazy(() => import('../apps/solitaire/solitaire')),
        size: { width: 800, height: 620 },
        minSize: { width: 380, height: 420 },
        keywords: 'game cards klondike'
    },
    {
        id: 'sticky-notes',
        name: 'Sticky Notes',
        component: lazy(() => import('../apps/sticky-notes/sticky-notes')),
        size: { width: 320, height: 360 },
        minSize: { width: 240, height: 200 },
        keywords: 'note reminder memo'
    },
    {
        id: 'taskmgr',
        name: 'Task Manager',
        component: lazy(() => import('../apps/task-manager/task-manager')),
        size: { width: 640, height: 520 },
        singleton: true,
        keywords: 'process performance'
    },
    {
        id: 'vscode',
        name: 'Visual Studio Code',
        component: lazy(() => import('../apps/vscode/vscode')),
        size: { width: 1100, height: 660 },
        minSize: { width: 420, height: 300 },
        singleton: true,
        keywords: 'vscode code editor source github repository'
    },
    {
        id: 'wordpad',
        name: 'WordPad',
        component: lazy(() => import('../apps/wordpad/wordpad')),
        size: { width: 880, height: 600 },
        minSize: { width: 340, height: 320 },
        keywords: 'word document rich text write'
    },
    {
        id: 'run',
        name: 'Run',
        component: lazy(() => import('../apps/run/run')),
        size: { width: 400, height: 190 },
        singleton: true,
        resizable: false,
        hidden: true
    }
]

export const APPS = ALL_APPS.filter((app) => !app.hidden)

export const appById = (id: string) => ALL_APPS.find((app) => app.id === id)

export const searchApps = (query: string) => {
    const needle = query.trim().toLowerCase()
    return needle ? APPS.filter((app) => `${app.name} ${app.keywords ?? ''}`.toLowerCase().includes(needle)) : []
}

export const appForFile = (node: FsNode) => {
    if (node.type === 'folder') return 'explorer'
    if (isImage(node)) return 'photos'
    if (isMedia(node)) return 'media-player'
    if (extensionOf(node.name) === 'doc') return 'wordpad'
    return ['htm', 'html'].includes(extensionOf(node.name)) ? 'edge' : 'notepad'
}
