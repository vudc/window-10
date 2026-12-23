export type Theme = 'light' | 'dark'
export type IconSize = 'small' | 'medium' | 'large'
export const ICON_SIZES: IconSize[] = ['large', 'medium', 'small']
export type SortKey = 'name' | 'type' | 'modified' | 'size'

export interface GridPosition {
    column: number
    row: number
}

export interface Settings {
    theme: Theme
    accent: string
    wallpaper: string
    wallpaperFit: 'cover' | 'contain' | 'repeat'
    transparency: boolean
    accentTaskbar: boolean
    volume: number
    muted: boolean
    brightness: number
    nightLight: boolean
    wifi: boolean
    network: string
    bluetooth: boolean
    airplane: boolean
    focusAssist: boolean
    location: boolean
    batterySaver: boolean
    language: 'ENG' | 'VIE'
    clock24: boolean
    snapWindows: boolean
    snapAssist: boolean
    showSeconds: boolean
    autoHideTaskbar: boolean
    screenSaverMinutes: number
    userName: string
    lockWallpaper: string
    iconSize: IconSize
    showIcons: boolean
    iconPositions: Record<string, GridPosition>
    pinned: string[]
    tiles: string[]
}

export const ACCENTS = [
    '#ffb900',
    '#f7630c',
    '#da3b01',
    '#e81123',
    '#c30052',
    '#bf0077',
    '#9a0089',
    '#744da9',
    '#0078d7',
    '#0063b1',
    '#2d7d9a',
    '#00777d',
    '#038387',
    '#10893e',
    '#107c10',
    '#5d5a58'
]

export const WALLPAPERS = [
    '/assets/images/background.jpg',
    '/assets/images/dunes.svg',
    '/assets/images/lake.svg',
    '/assets/images/night.svg'
]

export const SOLID_COLORS = ['#0063b1', '#2d7d9a', '#107c10', '#ca5010', '#a4262c', '#5c2e91', '#4c4a48', '#000000']

export const defaultSettings: Settings = {
    theme: 'light',
    accent: '#0078d7',
    wallpaper: WALLPAPERS[0],
    wallpaperFit: 'cover',
    transparency: true,
    accentTaskbar: false,
    volume: 60,
    muted: false,
    brightness: 100,
    nightLight: false,
    wifi: true,
    network: 'HOME',
    bluetooth: true,
    airplane: false,
    focusAssist: false,
    location: false,
    batterySaver: false,
    language: 'ENG',
    clock24: false,
    snapWindows: true,
    snapAssist: true,
    showSeconds: false,
    autoHideTaskbar: false,
    screenSaverMinutes: 0,
    userName: 'Guest',
    lockWallpaper: '',
    iconSize: 'medium',
    showIcons: true,
    iconPositions: {},
    pinned: ['explorer', 'edge', 'notepad', 'settings'],
    tiles: [
        'edge',
        'calendar',
        'explorer',
        'photos',
        'media-player',
        'calculator',
        'paint',
        'notepad',
        'wordpad',
        'terminal',
        'solitaire',
        'minesweeper',
        'clock',
        'sticky-notes',
        'settings',
        'taskmgr'
    ]
}
