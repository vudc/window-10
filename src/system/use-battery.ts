import { useEffect, useState } from 'react'

interface BatteryManager extends EventTarget {
    level: number
    charging: boolean
}

export const useBattery = () => {
    const [battery, setBattery] = useState({ level: 100, charging: true })

    useEffect(() => {
        let manager: BatteryManager
        let cancelled = false
        const update = () => setBattery({ level: Math.round(manager.level * 100), charging: manager.charging })
        const request = (navigator as Navigator & { getBattery?: () => Promise<BatteryManager> }).getBattery?.()
        request
            ?.then((result) => {
                if (cancelled) return
                manager = result
                update()
                manager.addEventListener('levelchange', update)
                manager.addEventListener('chargingchange', update)
            })
            .catch(() => undefined)
        return () => {
            cancelled = true
            manager?.removeEventListener('levelchange', update)
            manager?.removeEventListener('chargingchange', update)
        }
    }, [])

    return battery
}
