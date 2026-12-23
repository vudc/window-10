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

export const writeChanges = async (previous: FileSystem, next: FileSystem) => {
    const database = await connect()
    const transaction = database.transaction(STORE, 'readwrite')
    const store = transaction.objectStore(STORE)
    Object.keys(next).forEach((id) => next[id] !== previous[id] && store.put(next[id]))
    Object.keys(previous).forEach((id) => !next[id] && store.delete(id))
    return new Promise<void>((resolve, reject) => {
        transaction.oncomplete = () => resolve()
        transaction.onabort = () => reject(transaction.error)
    })
}

export const clearFiles = async () => {
    const database = await connect()
    await promisify(database.transaction(STORE, 'readwrite').objectStore(STORE).clear())
}
