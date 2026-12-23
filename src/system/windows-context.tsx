import { createContext, MutableRefObject, ReactNode, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import { initialWindows, Size, WindowAction, WindowPayload, windowsReducer, WindowsState } from '../lib/window-manager'
import { appById } from './apps'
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

const readArea = (): Size => ({ width: window.innerWidth, height: window.innerHeight - TASKBAR_HEIGHT })

const WindowsStateContext = createContext<WindowsState>(null)
const WindowsApiContext = createContext<WindowsApi>(null)
const AreaContext = createContext<Size>(null)

export const WindowsProvider = ({ children }: { children: ReactNode }) => {
    const { closeFlyout } = useShell()
    const [state, dispatch] = useReducer(windowsReducer, initialWindows)
    const [areaSize, setAreaSize] = useState(readArea)
    const area = useRef(areaSize)
    const latest = useRef(state)
    const sequence = useRef(0)
    const guards = useRef(new Map<string, CloseGuard>())

    useLayoutEffect(() => {
        latest.current = state
    }, [state])

    useEffect(() => {
        const onResize = () => {
            area.current = readArea()
            setAreaSize(area.current)
        }
        window.addEventListener('resize', onResize)
        return () => window.removeEventListener('resize', onResize)
    }, [])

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

export const useCloseGuard = (id: string, guard: CloseGuard | null) => {
    const { setGuard } = useWindowsApi()
    useEffect(() => {
        setGuard(id, guard)
        return () => setGuard(id, null)
    }, [setGuard, id, guard])
}
