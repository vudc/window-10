import { useSyncExternalStore } from 'react'
import { load, save } from './storage'

export const createStore = <T>(key: string, initial: T) => {
    let value: T | undefined
    const listeners = new Set<() => void>()

    const get = () => {
        if (value === undefined) value = load<T>(key) ?? initial
        return value
    }
    const set = (update: (current: T) => T) => {
        value = update(get())
        save(key, value)
        listeners.forEach((listener) => listener())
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
