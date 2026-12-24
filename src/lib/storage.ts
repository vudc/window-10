const PREFIX = 'window-10:'
const SIGNED_IN = `${PREFIX}signed-in`

export const isSignedIn = () => {
    try {
        return sessionStorage.getItem(SIGNED_IN) !== null
    } catch {
        return false
    }
}

export const setSignedIn = (signedIn: boolean) => {
    try {
        if (signedIn) sessionStorage.setItem(SIGNED_IN, '1')
        else sessionStorage.removeItem(SIGNED_IN)
    } catch {
        return
    }
}

export const onExternalChange = (key: string, listener: () => void) => {
    const onStorage = (event: StorageEvent) => event.key === PREFIX + key && listener()
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
}

export const load = <T>(key: string): T | null => {
    try {
        return JSON.parse(localStorage.getItem(PREFIX + key))
    } catch {
        return null
    }
}

export const save = (key: string, value: unknown) => {
    try {
        localStorage.setItem(PREFIX + key, JSON.stringify(value))
        return true
    } catch {
        return false
    }
}

export const clearAll = () =>
    Object.keys(localStorage)
        .filter((key) => key.startsWith(PREFIX))
        .forEach((key) => localStorage.removeItem(key))
