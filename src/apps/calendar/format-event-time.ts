import { formatTime } from '../../lib/clock'

export const formatEventTime = (time: string, clock24: boolean) => {
    if (!time) return 'All day'
    const [hours, minutes] = time.split(':').map(Number)
    return formatTime(new Date(2000, 0, 1, hours, minutes), clock24)
}
