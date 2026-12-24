import {
    createContext,
    MutableRefObject,
    ReactNode,
    useCallback,
    useContext,
    useEffect,
    useLayoutEffect,
    useMemo,
    useReducer,
    useRef,
    useState
} from 'react'
import { load, save } from '../lib/storage'
import {
    initialWindows,
    SavedSession,
    SavedWindow,
    saveSession,
    Size,
    WindowAction,
    WindowPayload,
    windowsOn,
    windowsReducer,
    WindowsState
} from '../lib/window-manager'
import { appById } from './apps'
import { useSettings } from './settings-context'
import { useShell } from './shell-context'

type CloseGuard = () => Promise<boolean>

interface WindowsApi {
    launch: (appId: string, payload?: WindowPayload) => void
    dispatch: (action: WindowAction) => void
    requestClose: (id: string) => Promise<boolean>
    requestCloseAll: () => Promise<boolean>
    setGuard: (id: string, guard: CloseGuard | null) => void
    area: MutableRefObject<Size>
}

const TASKBAR_HEIGHT = 40
const CLOSE_ANIMATION_MS = 130

const readArea = (taskbarHidden: boolean): Size => ({
    width: window.innerWidth,
    height: window.innerHeight - (taskbarHidden ? 0 : TASKBAR_HEIGHT)
})

const WindowsStateContext = createContext<WindowsState>(null)
const WindowsApiContext = createContext<WindowsApi>(null)
const AreaContext = createContext<Size>(null)

const isUsable = ({ appId, rect, payload }: SavedWindow) =>
    Boolean(appById(appId) && payload && rect) && [rect.x, rect.y, rect.width, rect.height].every(Number.isFinite)

const restoreSession = (empty: WindowsState) => {
    const session = load<SavedSession>('session')
    if (!session?.windows || !session.desktops?.includes(session.desktopId)) return empty
    const windows = session.windows.filter((w) => isUsable(w) && session.desktops.includes(w.desktopId))
    return windowsReducer(empty, { type: 'restore-session', session: { ...session, windows } })
}

export const WindowsProvider = ({ children }: { children: ReactNode }) => {
    const { closeFlyout } = useShell()
    const { autoHideTaskbar } = useSettings().settings
    const [state, dispatch] = useReducer(windowsReducer, initialWindows, restoreSession)
    const [areaSize, setAreaSize] = useState(() => readArea(autoHideTaskbar))
    const area = useRef(areaSize)
    const latest = useRef(state)
    const sequence = useRef(state.windows.length)
    const guards = useRef(new Map<string, CloseGuard>())

    useLayoutEffect(() => {
        latest.current = state
    }, [state])

    useEffect(() => {
        save('session', saveSession(state))
    }, [state])

    useEffect(() => {
        const warnUnsaved = (event: BeforeUnloadEvent) => {
            if (!guards.current.size) return
            event.preventDefault()
            event.returnValue = ''
        }
        window.addEventListener('beforeunload', warnUnsaved)
        return () => window.removeEventListener('beforeunload', warnUnsaved)
    }, [])

    useEffect(() => {
        const onResize = () => {
            area.current = readArea(autoHideTaskbar)
            setAreaSize(area.current)
        }
        onResize()
        window.addEventListener('resize', onResize)
        return () => window.removeEventListener('resize', onResize)
    }, [autoHideTaskbar])

    const launch = useCallback(
        (appId: string, payload?: WindowPayload) => {
            const app = appById(appId)
            if (!app) return
            closeFlyout()
            dispatch({
                type: 'open',
                id: `w${++sequence.current}`,
                appId,
                title: app.name,
                size: app.size,
                area: area.current,
                singleton: app.singleton,
                corner: app.resizable === false,
                payload
            })
        },
        [closeFlyout]
    )

    const setGuard = useCallback((id: string, guard: CloseGuard | null) => {
        if (guard) guards.current.set(id, guard)
        else guards.current.delete(id)
    }, [])

    const requestClose = useCallback(async (id: string) => {
        const guard = guards.current.get(id)
        if (guard) {
            dispatch({ type: 'focus', id })
            if (!(await guard())) return false
        }
        guards.current.delete(id)
        dispatch({ type: 'begin-close', id })
        setTimeout(() => dispatch({ type: 'close', id }), CLOSE_ANIMATION_MS)
        return true
    }, [])

    const requestCloseAll = useCallback(async () => {
        for (const { id } of latest.current.windows) {
            if (!(await requestClose(id))) return false
        }
        return true
    }, [requestClose])

    const api = useMemo(
        () => ({ launch, dispatch, requestClose, requestCloseAll, setGuard, area }),
        [launch, requestClose, requestCloseAll, setGuard]
    )
    return (
        <WindowsApiContext.Provider value={api}>
            <AreaContext.Provider value={areaSize}>
                <WindowsStateContext.Provider value={state}>{children}</WindowsStateContext.Provider>
            </AreaContext.Provider>
        </WindowsApiContext.Provider>
    )
}

export const useWindows = () => useContext(WindowsStateContext)
export const useWindowsApi = () => useContext(WindowsApiContext)
export const useWorkArea = () => useContext(AreaContext)

export const useWindowTitle = (id: string, title: string) => {
    const { dispatch } = useWindowsApi()
    useEffect(() => dispatch({ type: 'set-title', id, title }), [dispatch, id, title])
}

export const useDesktopWindows = () => {
    const state = useWindows()
    return useMemo(() => windowsOn(state, state.desktopId), [state])
}

export const useRestorePayload = (id: string, payload: WindowPayload) => {
    const { dispatch } = useWindowsApi()
    const key = JSON.stringify(payload)
    useEffect(() => dispatch({ type: 'remember', id, payload: JSON.parse(key) }), [dispatch, id, key])
}

export const useCloseGuard = (id: string, guard: CloseGuard | null) => {
    const { setGuard } = useWindowsApi()
    useEffect(() => {
        setGuard(id, guard)
        return () => setGuard(id, null)
    }, [setGuard, id, guard])
}
