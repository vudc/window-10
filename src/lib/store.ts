import { useSyncExternalStore } from 'react'
import { load, onExternalChange, save } from './storage'

export const createStore = <T>(key: string, initial: T) => {
    let value: T | undefined
    const listeners = new Set<() => void>()
    const announce = () => listeners.forEach((listener) => listener())

    const get = () => {
        if (value === undefined) {
            value = load<T>(key) ?? initial
            onExternalChange(key, () => {
                value = load<T>(key) ?? initial
                announce()
            })
        }
        return value
    }
    const set = (update: (current: T) => T) => {
        value = update(get())
        save(key, value)
        announce()
    }
    const subscribe = (listener: () => void) => {
        listeners.add(listener)
        return () => {
            listeners.delete(listener)
        }
    }
    const use = () => useSyncExternalStore(subscribe, get, () => initial)

    return { get, set, use }
}
