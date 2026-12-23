import type { DragEvent } from 'react'

const MIME = 'application/x-window-10-items'

export const setDraggedItems = (event: DragEvent, ids: string[]) => {
    event.dataTransfer.setData(MIME, JSON.stringify(ids))
    event.dataTransfer.effectAllowed = 'move'
}

export const hasDraggedItems = (event: DragEvent) => event.dataTransfer.types.includes(MIME) || event.dataTransfer.types.includes('Files')

export const getDraggedItems = (event: DragEvent): string[] => {
    try {
        return JSON.parse(event.dataTransfer.getData(MIME)) ?? []
    } catch {
        return []
    }
}
