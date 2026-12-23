import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { defaultSettings, ICON_SIZES, Settings } from '../lib/settings'
import { load, onExternalChange, save } from '../lib/storage'

interface SettingsApi {
    settings: Settings
    change: (values: Partial<Settings> | ((current: Settings) => Partial<Settings>)) => void
}

const SettingsContext = createContext<SettingsApi>(null)

const loadSettings = (): Settings => {
    const settings = { ...defaultSettings, ...load<Settings>('settings') }
    return ICON_SIZES.includes(settings.iconSize) ? settings : { ...settings, iconSize: defaultSettings.iconSize }
}

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
    const [settings, setSettings] = useState(loadSettings)

    const change = useCallback<SettingsApi['change']>(
        (values) => setSettings((current) => ({ ...current, ...(typeof values === 'function' ? values(current) : values) })),
        []
    )

    useEffect(() => {
        save('settings', settings)
    }, [settings])

    useEffect(() => onExternalChange('settings', () => setSettings(loadSettings())), [])

    const api = useMemo(() => ({ settings, change }), [settings, change])
    return <SettingsContext.Provider value={api}>{children}</SettingsContext.Provider>
}

export const useSettings = () => useContext(SettingsContext)
