export const formatTime = (date: Date, clock24: boolean, seconds = false) =>
    date.toLocaleTimeString('en-US', {
        hour: clock24 ? '2-digit' : 'numeric',
        minute: '2-digit',
        second: seconds ? '2-digit' : undefined,
        hourCycle: clock24 ? 'h23' : 'h12'
    })

export const formatLongDate = (date: Date) => date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
