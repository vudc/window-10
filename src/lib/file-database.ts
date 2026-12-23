import type { FileSystem, FsNode } from './file-system'

const DATABASE = 'window-10'
const STORE = 'files'

const promisify = <T>(request: IDBRequest<T>) =>
    new Promise<T>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
    })

const openDatabase = () => {
    const request = indexedDB.open(DATABASE, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' })
    return promisify(request)
}

let connection: Promise<IDBDatabase> | null = null
const connect = () => (connection = connection ?? openDatabase())

export const readFiles = async (): Promise<FileSystem | null> => {
    const database = await connect()
    const nodes: FsNode[] = await promisify(database.transaction(STORE).objectStore(STORE).getAll())
    return nodes.length ? Object.fromEntries(nodes.map((node) => [node.id, node])) : null
}

type Change = (store: IDBObjectStore) => void

const commit = (database: IDBDatabase, changes: Change[]) =>
    new Promise<void>((resolve, reject) => {
        const transaction = database.transaction(STORE, 'readwrite')
        transaction.oncomplete = () => resolve()
        transaction.onabort = () => reject(transaction.error)
        changes.forEach((change) => change(transaction.objectStore(STORE)))
    })

export const writeChanges = async (previous: FileSystem, next: FileSystem): Promise<FileSystem> => {
    const database = await connect()
    const removed = Object.keys(previous).filter((id) => !next[id])
    const changed = Object.keys(next).filter((id) => next[id] !== previous[id])
    const remove =
        (id: string): Change =>
        (store) =>
            store.delete(id)
    const put =
        (id: string): Change =>
        (store) =>
            store.put(next[id])
    try {
        await commit(database, [...removed.map(remove), ...changed.map(put)])
        return next
    } catch {
        return writeOneByOne(database, previous, next, removed, changed, remove, put)
    }
}

const writeOneByOne = async (
    database: IDBDatabase,
    previous: FileSystem,
    next: FileSystem,
    removed: string[],
    changed: string[],
    remove: (id: string) => Change,
    put: (id: string) => Change
) => {
    const written = { ...previous }
    for (const id of removed) {
        await commit(database, [remove(id)]).then(
            () => delete written[id],
            () => undefined
        )
    }
    for (const id of changed) {
        await commit(database, [put(id)]).then(
            () => (written[id] = next[id]),
            () => undefined
        )
    }
    return written
}

export const clearFiles = async () => {
    const database = await connect()
    await promisify(database.transaction(STORE, 'readwrite').objectStore(STORE).clear())
}
