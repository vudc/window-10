let context: AudioContext | null = null

const NOTES = { notify: [880, 1320], error: [330, 262], volume: [660], alarm: [988, 988, 988, 1319] }

export const playSound = (name: keyof typeof NOTES, volume: number) => {
    if (volume <= 0 || typeof AudioContext === 'undefined') return
    context = context ?? new AudioContext()
    NOTES[name].forEach((frequency, index) => {
        const start = context.currentTime + index * 0.09
        const oscillator = context.createOscillator()
        const gain = context.createGain()
        oscillator.frequency.value = frequency
        gain.gain.setValueAtTime((volume / 100) * 0.12, start)
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28)
        oscillator.connect(gain).connect(context.destination)
        oscillator.start(start)
        oscillator.stop(start + 0.3)
    })
}
