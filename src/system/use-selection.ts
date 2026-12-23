import { useCallback, useMemo, useRef, useState } from 'react'

interface Modifiers {
    ctrlKey?: boolean
    metaKey?: boolean
    shiftKey?: boolean
}

export const useSelection = (order: string[]) => {
    const [ids, setIds] = useState<string[]>([])
    const anchor = useRef<string>(null)
    const orderRef = useRef(order)
    orderRef.current = order

    const select = useCallback((id: string, { ctrlKey, metaKey, shiftKey }: Modifiers = {}) => {
        const list = orderRef.current
        if (shiftKey && list.includes(anchor.current)) {
            const [from, to] = [list.indexOf(anchor.current), list.indexOf(id)].sort((a, b) => a - b)
            setIds(list.slice(from, to + 1))
            return
        }
        anchor.current = id
        setIds((current) => {
            if (!ctrlKey && !metaKey) return [id]
            return current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
        })
    }, [])

    const selected = useMemo(() => ids.filter((id) => order.includes(id)), [ids, order])
    return { selected, select, setSelected: setIds }
}

export type Selection = ReturnType<typeof useSelection>
