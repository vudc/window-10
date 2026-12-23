const PREFIX = 'window-10:'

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
