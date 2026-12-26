import { AppProps } from '../../system/apps'
import { useWindows, useWindowTitle } from '../../system/windows-context'
import styles from './vscode.module.scss'

// vscode.dev and github.dev refuse to load inside another page; github1s is a read-only VS Code that allows it.
const REPO_URL = 'https://github1s.com/vudc/window-10'

const VsCode = ({ windowId }: AppProps) => {
    const { activeId } = useWindows()
    useWindowTitle(windowId, 'window-10 - Visual Studio Code')

    return (
        <div className={styles.vscode}>
            <iframe
                title="window-10 repository"
                src={REPO_URL}
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"
                allow="clipboard-read; clipboard-write"
                referrerPolicy="no-referrer"
            />
            {activeId !== windowId && <div className={styles.shield} />}
        </div>
    )
}

export default VsCode
