import { useMemo } from 'react'
import { MenuItem, Phase, useShell } from './shell-context'
import { useWindowsApi } from './windows-context'

export const usePower = () => {
    const { setPhase, closeFlyout } = useShell()
    const { requestCloseAll } = useWindowsApi()

    return useMemo(() => {
        const lock = () => setPhase('lock')
        const leave = async (phase: Phase) => {
            closeFlyout()
            if (await requestCloseAll()) setPhase(phase)
        }
        const menu: MenuItem[] = [
            { label: 'Sleep', onSelect: lock },
            { label: 'Shut down', onSelect: () => leave('shutting-down') },
            { label: 'Restart', onSelect: () => leave('restarting') }
        ]
        return { lock, signOut: () => leave('lock'), menu }
    }, [setPhase, closeFlyout, requestCloseAll])
}
