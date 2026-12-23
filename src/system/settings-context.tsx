import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { defaultSettings, Settings } from '../lib/settings'
import { load, save } from '../lib/storage'

interface SettingsApi {
    settings: Settings
    change: (values: Partial<Settings> | ((current: Settings) => Partial<Settings>)) => void
}

const SettingsContext = createContext<SettingsApi>(null)

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
    const [settings, setSettings] = useState<Settings>(() => ({ ...defaultSettings, ...load<Settings>('settings') }))

    const change = useCallback<SettingsApi['change']>(
        (values) => setSettings((current) => ({ ...current, ...(typeof values === 'function' ? values(current) : values) })),
        []
    )

    useEffect(() => {
        save('settings', settings)
    }, [settings])

    const api = useMemo(() => ({ settings, change }), [settings, change])
    return <SettingsContext.Provider value={api}>{children}</SettingsContext.Provider>
}

export const useSettings = () => useContext(SettingsContext)
