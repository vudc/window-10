import { useEffect, useState } from 'react'

export const useNow = () => {
    const [now, setNow] = useState(() => new Date())
    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>
        const tick = () => {
            setNow(new Date())
            timer = setTimeout(tick, 1000 - (Date.now() % 1000))
        }
        timer = setTimeout(tick, 1000 - (Date.now() % 1000))
        return () => clearTimeout(timer)
    }, [])
    return now
}
