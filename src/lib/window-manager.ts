export interface Rect {
    x: number
    y: number
    width: number
    height: number
}

export interface Size {
    width: number
    height: number
}

export type SnapZone = 'left' | 'right' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
export type WindowMode = 'normal' | 'maximized' | SnapZone

export interface WindowPayload {
    folderId?: string
    nodeId?: string
    noteId?: string
    date?: string
    section?: string
    url?: string
}

export interface WindowState {
    id: string
    appId: string
    title: string
    rect: Rect
    mode: WindowMode
    minimized: boolean
    closing: boolean
    z: number
    desktopId: number
    payload: WindowPayload
    restore?: WindowPayload
}

export interface SnapAssist {
    zone: SnapZone
    candidates: string[]
}

export interface SavedWindow {
    appId: string
    title: string
    rect: Rect
    mode: WindowMode
    minimized: boolean
    desktopId: number
    payload: WindowPayload
}

export interface SavedSession {
    windows: SavedWindow[]
    desktops: number[]
    desktopId: number
}

export interface WindowsState {
    windows: WindowState[]
    activeId: string | null
    topZ: number
    hiddenByShowDesktop: string[]
    desktops: number[]
    desktopId: number
    assist: SnapAssist | null
}

export type WindowAction =
    | {
          type: 'open'
          id: string
          appId: string
          title: string
          size: Size
          area: Size
          payload?: WindowPayload
          singleton?: boolean
          corner?: boolean
      }
    | { type: 'close' | 'begin-close' | 'focus' | 'minimize' | 'toggle-maximize'; id: string }
    | { type: 'set-mode'; id: string; mode: WindowMode }
    | { type: 'snap'; id: string; mode: WindowMode; assist: boolean }
    | { type: 'remember'; id: string; payload: WindowPayload }
    | { type: 'add-desktop' }
    | { type: 'switch-desktop' | 'remove-desktop'; desktopId: number }
    | { type: 'move-to-desktop'; id: string; desktopId: number }
    | { type: 'restore-session'; session: SavedSession }
    | { type: 'set-rect'; id: string; rect: Rect }
    | { type: 'set-title'; id: string; title: string }
    | { type: 'blur' | 'toggle-desktop' | 'reset' }

export const initialWindows: WindowsState = {
    windows: [],
    activeId: null,
    topZ: 1,
    hiddenByShowDesktop: [],
    desktops: [1],
    desktopId: 1,
    assist: null
}

const CASCADE_STEP = 28
const CASCADE_LENGTH = 8
const SNAP_EDGE = 12
const SNAP_CORNER = 90
const COMPACT_WIDTH = 720
const VISIBLE_TITLE = 80

const OPPOSITE: Partial<Record<WindowMode, SnapZone>> = { left: 'right', right: 'left' }

export const windowsOn = ({ windows }: WindowsState, desktopId: number) => windows.filter((w) => w.desktopId === desktopId)

const topVisible = (state: WindowsState) =>
    windowsOn(state, state.desktopId)
        .filter((w) => !w.minimized && !w.closing)
        .reduce<WindowState | null>((top, w) => (!top || w.z > top.z ? w : top), null)

const patch = (state: WindowsState, id: string, change: Partial<WindowState>): WindowsState => ({
    ...state,
    windows: state.windows.map((w) => (w.id === id ? { ...w, ...change } : w))
})

const raise = (state: WindowsState, id: string, change: Partial<WindowState> = {}): WindowsState => {
    const z = state.topZ + 1
    const desktopId = state.windows.find((w) => w.id === id)?.desktopId ?? state.desktopId
    return { ...patch(state, id, { ...change, minimized: false, z }), desktopId, activeId: id, topZ: z, hiddenByShowDesktop: [] }
}

const activateNext = (state: WindowsState): WindowsState => ({ ...state, activeId: topVisible(state)?.id ?? null })

export const initialRect = (size: Size, area: Size, index: number): Rect => {
    const width = Math.min(size.width, area.width)
    const height = Math.min(size.height, area.height)
    const offset = (index % CASCADE_LENGTH) * CASCADE_STEP
    return {
        width,
        height,
        x: Math.max(0, Math.min((area.width - width) / 2 - 80 + offset, area.width - width)),
        y: Math.max(0, Math.min((area.height - height) / 3 - 20 + offset, area.height - height))
    }
}

const cornerRect = (size: Size, area: Size): Rect => {
    const width = Math.min(size.width, area.width)
    return { width, height: size.height, x: 0, y: Math.max(0, area.height - size.height) }
}

const reduce = (state: WindowsState, action: WindowAction): WindowsState => {
    switch (action.type) {
        case 'open': {
            const existing = action.singleton && state.windows.find((w) => w.appId === action.appId && !w.closing)
            if (existing) return raise(state, existing.id, { payload: action.payload ?? existing.payload })
            const z = state.topZ + 1
            const opened: WindowState = {
                id: action.id,
                appId: action.appId,
                title: action.title,
                rect: action.corner ? cornerRect(action.size, action.area) : initialRect(action.size, action.area, state.windows.length),
                mode: action.area.width < COMPACT_WIDTH && !action.corner ? 'maximized' : 'normal',
                minimized: false,
                closing: false,
                z,
                desktopId: state.desktopId,
                payload: action.payload ?? {}
            }
            return { ...state, windows: [...state.windows, opened], activeId: opened.id, topZ: z, hiddenByShowDesktop: [] }
        }
        case 'begin-close':
            return activateNext(patch(state, action.id, { closing: true }))
        case 'close': {
            const next = { ...state, windows: state.windows.filter((w) => w.id !== action.id) }
            return state.activeId === action.id ? activateNext(next) : next
        }
        case 'focus': {
            const target = state.windows.find((w) => w.id === action.id)
            if (!target || target.closing || (state.activeId === action.id && !target.minimized)) return state
            return raise(state, action.id)
        }
        case 'minimize':
            return activateNext(patch(state, action.id, { minimized: true }))
        case 'toggle-maximize': {
            const target = state.windows.find((w) => w.id === action.id)
            return target ? raise(state, action.id, { mode: target.mode === 'maximized' ? 'normal' : 'maximized' }) : state
        }
        case 'set-mode':
            return raise(state, action.id, { mode: action.mode })
        case 'snap': {
            const snapped = raise(state, action.id, { mode: action.mode })
            const zone = OPPOSITE[action.mode]
            const candidates = windowsOn(state, state.desktopId)
                .filter((w) => w.id !== action.id && !w.minimized && !w.closing)
                .map((w) => w.id)
            return action.assist && zone && candidates.length ? { ...snapped, assist: { zone, candidates } } : snapped
        }
        case 'remember':
            return patch(state, action.id, { restore: action.payload })
        case 'add-desktop': {
            const desktopId = Math.max(...state.desktops) + 1
            return { ...state, desktops: [...state.desktops, desktopId], desktopId, activeId: null, hiddenByShowDesktop: [] }
        }
        case 'switch-desktop':
            return state.desktops.includes(action.desktopId) && action.desktopId !== state.desktopId
                ? activateNext({ ...state, desktopId: action.desktopId, hiddenByShowDesktop: [] })
                : state
        case 'remove-desktop': {
            const position = state.desktops.indexOf(action.desktopId)
            if (position < 0 || state.desktops.length === 1) return state
            const target = state.desktops[position === 0 ? 1 : position - 1]
            return activateNext({
                ...state,
                windows: state.windows.map((w) => (w.desktopId === action.desktopId ? { ...w, desktopId: target } : w)),
                desktops: state.desktops.filter((id) => id !== action.desktopId),
                desktopId: state.desktopId === action.desktopId ? target : state.desktopId,
                hiddenByShowDesktop: []
            })
        }
        case 'move-to-desktop':
            return state.desktops.includes(action.desktopId)
                ? activateNext(patch(state, action.id, { desktopId: action.desktopId }))
                : state
        case 'restore-session': {
            const { desktops, desktopId, windows } = action.session
            const restored = windows.map((w, index) => ({ ...w, id: `w${index + 1}`, closing: false, z: index + 2 }))
            return activateNext({ ...initialWindows, windows: restored, desktops, desktopId, topZ: windows.length + 1 })
        }
        case 'set-rect':
            return patch(state, action.id, { rect: action.rect, mode: 'normal' })
        case 'set-title': {
            const target = state.windows.find((w) => w.id === action.id)
            return !target || target.title === action.title ? state : patch(state, action.id, { title: action.title })
        }
        case 'blur':
            return state.activeId === null ? state : { ...state, activeId: null }
        case 'toggle-desktop': {
            const visible = windowsOn(state, state.desktopId)
                .filter((w) => !w.minimized)
                .map((w) => w.id)
            if (visible.length > 0) {
                return {
                    ...state,
                    windows: state.windows.map((w) => (visible.includes(w.id) ? { ...w, minimized: true } : w)),
                    activeId: null,
                    hiddenByShowDesktop: visible
                }
            }
            const restored = state.windows.map((w) => (state.hiddenByShowDesktop.includes(w.id) ? { ...w, minimized: false } : w))
            return activateNext({ ...state, windows: restored, hiddenByShowDesktop: [] })
        }
        case 'reset':
            return initialWindows
    }
}

const KEEPS_ASSIST: WindowAction['type'][] = ['snap', 'set-title', 'remember']

export const windowsReducer = (state: WindowsState, action: WindowAction): WindowsState => {
    const next = reduce(state, action)
    return next.assist && !KEEPS_ASSIST.includes(action.type) ? { ...next, assist: null } : next
}

export const saveSession = ({ windows, desktops, desktopId }: WindowsState): SavedSession => ({
    desktops,
    desktopId,
    windows: [...windows]
        .filter((w) => !w.closing)
        .sort((a, b) => a.z - b.z)
        .map(({ appId, title, rect, mode, minimized, desktopId: home, payload, restore }) => ({
            appId,
            title,
            rect,
            mode,
            minimized,
            desktopId: home,
            payload: restore ?? payload
        }))
})

export const boundsFor = (mode: WindowMode, rect: Rect, area: Size): Rect => {
    const halfWidth = Math.round(area.width / 2)
    const halfHeight = Math.round(area.height / 2)
    if (mode === 'normal') {
        return {
            ...rect,
            x: Math.min(Math.max(rect.x, VISIBLE_TITLE - rect.width), Math.max(0, area.width - VISIBLE_TITLE)),
            y: Math.min(Math.max(rect.y, 0), Math.max(0, area.height - 32))
        }
    }
    if (mode === 'maximized') return { x: 0, y: 0, width: area.width, height: area.height }
    return {
        x: mode.includes('right') ? halfWidth : 0,
        y: mode.startsWith('bottom') ? halfHeight : 0,
        width: mode.includes('right') ? area.width - halfWidth : halfWidth,
        height: mode === 'left' || mode === 'right' ? area.height : mode.startsWith('bottom') ? area.height - halfHeight : halfHeight
    }
}

export const snapTarget = (x: number, y: number, area: Size): WindowMode | null => {
    const nearTop = y < SNAP_CORNER
    const nearBottom = y > area.height - SNAP_CORNER
    if (x <= SNAP_EDGE) return nearTop ? 'top-left' : nearBottom ? 'bottom-left' : 'left'
    if (x >= area.width - SNAP_EDGE) return nearTop ? 'top-right' : nearBottom ? 'bottom-right' : 'right'
    return y <= 4 ? 'maximized' : null
}

export const resizeRect = (start: Rect, edge: string, dx: number, dy: number, min: Size): Rect => {
    const next = { ...start }
    if (edge.includes('e')) next.width = Math.max(min.width, start.width + dx)
    if (edge.includes('s')) next.height = Math.max(min.height, start.height + dy)
    if (edge.includes('w')) {
        next.width = Math.max(min.width, start.width - dx)
        next.x = start.x + start.width - next.width
    }
    if (edge.includes('n')) {
        const limitedDy = Math.max(dy, -start.y)
        next.height = Math.max(min.height, start.height - limitedDy)
        next.y = start.y + start.height - next.height
    }
    return next
}

export interface Slot {
    x: number
    y: number
    scale: number
}

const SLOT_GAP = 48
const SLOT_TOP = 110

export const taskViewSlots = (rects: Size[], area: Size): Slot[] => {
    if (!rects.length) return []
    const columns = Math.ceil(Math.sqrt((rects.length * area.width) / area.height / 1.6)) || 1
    const rows = Math.ceil(rects.length / columns)
    const cellWidth = (area.width - SLOT_GAP * (columns + 1)) / columns
    const cellHeight = (area.height - SLOT_TOP - SLOT_GAP * (rows + 1)) / rows
    return rects.map(({ width, height }, index) => {
        const row = Math.floor(index / columns)
        const inRow = row === rows - 1 ? rects.length - row * columns : columns
        const rowWidth = inRow * cellWidth + (inRow - 1) * SLOT_GAP
        const scale = Math.max(0.05, Math.min(cellWidth / width, cellHeight / height, 0.75))
        const cellX = (area.width - rowWidth) / 2 + (index % columns) * (cellWidth + SLOT_GAP)
        const cellY = SLOT_TOP + SLOT_GAP + row * (cellHeight + SLOT_GAP)
        return { scale, x: cellX + (cellWidth - width * scale) / 2, y: cellY + (cellHeight - height * scale) / 2 }
    })
}
