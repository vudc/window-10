export interface CalendarDay {
    date: Date
    inMonth: boolean
}

const WEEKS_SHOWN = 6

export const monthGrid = (year: number, month: number): CalendarDay[] => {
    const leading = new Date(year, month, 1).getDay()
    return Array.from({ length: WEEKS_SHOWN * 7 }, (_, index) => {
        const date = new Date(year, month, index - leading + 1)
        return { date, inMonth: date.getMonth() === month }
    })
}

export const isSameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString()
