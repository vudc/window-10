import {
    childrenOf,
    copyNode,
    createNode,
    DRIVE,
    type FileSystem,
    findChild,
    FsError,
    isInside,
    type FsNode,
    moveNode,
    newId,
    pathOf,
    purgeNode,
    renameNode,
    resolvePath,
    sizeOf,
    writeFile
} from './file-system'

export interface TerminalResult {
    output: string
    fs: FileSystem
    cwd: string
    clear?: boolean
    exit?: boolean
    launch?: string
}

interface Context {
    fs: FileSystem
    cwd: string
    args: string[]
    rest: string
}

type Command = { help: string; run: (context: Context) => Partial<TerminalResult> }

const NOT_FOUND = 'The system cannot find the path specified.'
const FILE_NOT_FOUND = 'The system cannot find the file specified.'
const SYNTAX = 'The syntax of the command is incorrect.'

const tokenize = (text: string) => (text.match(/"[^"]*"|\S+/g) ?? []).map((part) => part.replace(/^"|"$/g, ''))

const need = (node: FsNode | null, type: FsNode['type'] | null, message: string) => {
    if (!node || (type && node.type !== type)) throw new FsError(message)
    return node
}

const locate = (fs: FileSystem, cwd: string, path: string) => {
    const cut = path.replace(/\//g, '\\').lastIndexOf('\\')
    const parentPath = cut < 0 ? '.' : path.slice(0, cut) || '\\'
    return { parent: need(resolvePath(fs, parentPath, cwd), 'folder', NOT_FOUND), name: path.slice(cut + 1) }
}

const pad = (value: number) => String(value).padStart(2, '0')

const stamp = (time: number) => {
    const date = new Date(time)
    const hours = date.getHours()
    const day = `${pad(date.getMonth() + 1)}/${pad(date.getDate())}/${date.getFullYear()}`
    return `${day}  ${pad(hours % 12 || 12)}:${pad(date.getMinutes())} ${hours < 12 ? 'AM' : 'PM'}`
}

const listDirectory = ({ fs, cwd, rest }: Context) => {
    const folder = need(resolvePath(fs, rest || '.', cwd), 'folder', 'File Not Found')
    const items = childrenOf(fs, folder.id)
    const lines = items.map((item) => {
        const detail = item.type === 'folder' ? '<DIR>         ' : sizeOf(fs, item.id).toLocaleString('en-US').padStart(14)
        return `${stamp(item.modified)}    ${detail} ${item.name}`
    })
    const files = items.filter((item) => item.type === 'file')
    const bytes = files.reduce((total, item) => total + sizeOf(fs, item.id), 0).toLocaleString('en-US')
    return {
        output: [
            ' Volume in drive C has no label.',
            '',
            ` Directory of ${pathOf(fs, folder.id)}`,
            '',
            ...lines,
            `${String(files.length).padStart(16)} File(s) ${bytes.padStart(14)} bytes`,
            `${String(items.length - files.length).padStart(16)} Dir(s)`
        ].join('\n')
    }
}

const drawTree = (fs: FileSystem, id: string, prefix = ''): string[] => {
    const folders = childrenOf(fs, id).filter((node) => node.type === 'folder')
    return folders.flatMap((node, index) => {
        const last = index === folders.length - 1
        return [`${prefix}${last ? '└───' : '├───'}${node.name}`, ...drawTree(fs, node.id, `${prefix}${last ? '    ' : '│   '}`)]
    })
}

const changeDirectory = ({ fs, cwd, rest }: Context) => {
    if (!rest) return { output: pathOf(fs, cwd) }
    return { cwd: need(resolvePath(fs, rest.replace(/^\/d\s+/i, ''), cwd), 'folder', NOT_FOUND).id }
}

const makeDirectory = ({ fs, cwd, args }: Context) => {
    if (!args.length) return { output: SYNTAX }
    return {
        fs: args.reduce((next, path) => {
            const { parent, name } = locate(next, cwd, path)
            if (findChild(next, parent.id, name)) throw new FsError(`A subdirectory or file ${path} already exists.`)
            return createNode(next, { id: newId(), parentId: parent.id, name, type: 'folder' })
        }, fs)
    }
}

const removeDirectory = ({ fs, cwd, args }: Context) => {
    const recursive = args.some((arg) => arg.toLowerCase() === '/s')
    const path = args.find((arg) => !arg.startsWith('/'))
    if (!path) return { output: SYNTAX }
    const folder = need(resolvePath(fs, path, cwd), 'folder', NOT_FOUND)
    if (isInside(fs, cwd, folder.id)) {
        return { output: 'The process cannot access the file because it is being used by another process.' }
    }
    if (!recursive && childrenOf(fs, folder.id).length) return { output: 'The directory is not empty.' }
    return { fs: purgeNode(fs, folder.id) }
}

const transfer =
    (operation: typeof moveNode, verb: string) =>
    ({ fs, cwd, args }: Context) => {
        if (args.length < 2) return { output: SYNTAX }
        const source = need(resolvePath(fs, args[0], cwd), null, FILE_NOT_FOUND)
        const folder = resolvePath(fs, args[1], cwd)
        if (folder?.type === 'folder') return { fs: operation(fs, source.id, folder.id), output: `        1 file(s) ${verb}.` }
        const { parent, name } = locate(fs, cwd, args[1])
        if (findChild(fs, parent.id, name)) return { output: `${args[1]} already exists.` }
        const before = new Set(Object.keys(fs))
        const next = operation(fs, source.id, parent.id)
        const target = Object.keys(next).find((id) => !before.has(id) && next[id].parentId === parent.id) ?? source.id
        return { fs: renameNode(next, target, name), output: `        1 file(s) ${verb}.` }
    }

const echo = ({ fs, cwd, rest }: Context) => {
    const redirect = rest.match(/^((?:[^">]|"[^"]*")*?)\s*(>>?)\s*(\S.*)$/)
    if (!redirect) return { output: rest || 'ECHO is on.' }
    const [, text, mode, target] = redirect
    const path = target.replace(/^"|"$/g, '')
    const existing = resolvePath(fs, path, cwd)
    if (existing?.type === 'folder') return { output: 'Access is denied.' }
    if (existing) return { fs: writeFile(fs, existing.id, mode === '>>' ? `${existing.content}${text}\n` : `${text}\n`) }
    const { parent, name } = locate(fs, cwd, path)
    return { fs: createNode(fs, { id: newId(), parentId: parent.id, name, type: 'file', content: `${text}\n` }) }
}

const rename = ({ fs, cwd, args }: Context) => {
    if (args.length !== 2) return { output: SYNTAX }
    return { fs: renameNode(fs, need(resolvePath(fs, args[0], cwd), null, FILE_NOT_FOUND).id, args[1]) }
}

const SYSTEM_INFO = [
    'Host Name:           WEB-DESKTOP',
    'OS Name:             Windows 10 Web Edition',
    'OS Version:          10.0.19045',
    'System Type:         Browser-based PC'
].join('\n')

const COMMANDS: Record<string, Command> = {
    cd: { help: 'Displays or changes the current directory.', run: changeDirectory },
    cls: { help: 'Clears the screen.', run: () => ({ clear: true }) },
    copy: { help: 'Copies a file to another location.', run: transfer(copyNode, 'copied') },
    date: { help: 'Displays the date.', run: () => ({ output: `The current date is: ${new Date().toDateString()}` }) },
    del: {
        help: 'Deletes a file.',
        run: ({ fs, cwd, rest }) =>
            rest ? { fs: purgeNode(fs, need(resolvePath(fs, rest, cwd), 'file', `Could Not Find ${rest}`).id) } : { output: SYNTAX }
    },
    dir: { help: 'Displays a list of files and subdirectories.', run: listDirectory },
    echo: { help: 'Displays a message, or writes it to a file with >.', run: echo },
    exit: { help: 'Quits the Command Prompt.', run: () => ({ exit: true }) },
    help: {
        help: 'Lists the available commands.',
        run: () => ({
            output: Object.entries(COMMANDS)
                .map(([name, command]) => `${name.toUpperCase().padEnd(14)} ${command.help}`)
                .join('\n')
        })
    },
    hostname: { help: 'Prints the name of this computer.', run: () => ({ output: 'WEB-DESKTOP' }) },
    mkdir: { help: 'Creates a directory.', run: makeDirectory },
    move: { help: 'Moves a file or folder.', run: transfer(moveNode, 'moved') },
    ren: { help: 'Renames a file or folder.', run: rename },
    rmdir: { help: 'Removes a directory (/s removes its contents too).', run: removeDirectory },
    start: { help: 'Opens an app, for example: start notepad', run: ({ rest }) => (rest ? { launch: rest } : { output: SYNTAX }) },
    systeminfo: { help: 'Displays machine information.', run: () => ({ output: SYSTEM_INFO }) },
    time: { help: 'Displays the time.', run: () => ({ output: `The current time is: ${new Date().toLocaleTimeString()}` }) },
    tree: {
        help: 'Displays the folder structure.',
        run: ({ fs, cwd, rest }) => {
            const folder = need(resolvePath(fs, rest || '.', cwd), 'folder', NOT_FOUND)
            return { output: [pathOf(fs, folder.id), ...drawTree(fs, folder.id)].join('\n') }
        }
    },
    type: {
        help: 'Displays the contents of a text file.',
        run: ({ fs, cwd, rest }) =>
            rest ? { output: need(resolvePath(fs, rest, cwd), 'file', FILE_NOT_FOUND).content } : { output: SYNTAX }
    },
    ver: { help: 'Displays the Windows version.', run: () => ({ output: 'Microsoft Windows [Version 10.0.19045.3803]' }) },
    whoami: { help: 'Displays the current user.', run: () => ({ output: 'web-desktop\\guest' }) }
}

const ALIASES: Record<string, string> = { chdir: 'cd', md: 'mkdir', rd: 'rmdir', erase: 'del', rename: 'ren', '?': 'help' }

export const COMMAND_NAMES = Object.keys(COMMANDS)

export const runCommand = (line: string, fs: FileSystem, currentFolder: string): TerminalResult => {
    const cwd = fs[currentFolder] ? currentFolder : DRIVE
    const trimmed = line.trim()
    const base = { output: '', fs, cwd }
    if (!trimmed) return base
    const [, word, rest] = trimmed.match(/^(cd(?=[.\\])|[^\s]+)\s*(.*)$/i)
    const name = word.toLowerCase()
    const command = Object.prototype.hasOwnProperty.call(COMMANDS, ALIASES[name] ?? name) ? COMMANDS[ALIASES[name] ?? name] : null
    if (!command) {
        return { ...base, output: `'${word}' is not recognized as an internal or external command,\noperable program or batch file.` }
    }
    try {
        return { ...base, ...command.run({ fs, cwd, rest, args: tokenize(rest) }) }
    } catch (error) {
        if (error instanceof FsError) return { ...base, output: error.message }
        throw error
    }
}
