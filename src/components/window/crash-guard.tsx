import { Component, ReactNode } from 'react'

interface CrashGuardState {
    crashed: boolean
}

class CrashGuard extends Component<{ children: ReactNode }, CrashGuardState> {
    state: CrashGuardState = { crashed: false }

    static getDerivedStateFromError(): CrashGuardState {
        return { crashed: true }
    }

    render() {
        if (!this.state.crashed) return this.props.children
        return (
            <div role="alert" style={{ padding: 32, textAlign: 'center' }}>
                <p style={{ marginBottom: 12, fontSize: 18 }}>This app has stopped working.</p>
                <button style={{ padding: '6px 18px', background: 'var(--bg-control)' }} onClick={() => this.setState({ crashed: false })}>
                    Try again
                </button>
            </div>
        )
    }
}

export default CrashGuard
