import { createStore } from './store'

export interface Note {
    id: string
    text: string
    color: string
    modified: number
}

export const NOTE_COLORS = ['#fff2ab', '#cbf1c4', '#ffcce5', '#e7cfff', '#cde9ff', '#e1dfdd']

export const noteStore = createStore<Note[]>('notes', [])

export const createNote = () => {
    const note: Note = { id: `note${Date.now().toString(36)}`, text: '', color: NOTE_COLORS[0], modified: Date.now() }
    noteStore.set((notes) => [note, ...notes])
    return note.id
}

export const updateNote = (id: string, change: Partial<Note>) =>
    noteStore.set((notes) => notes.map((note) => (note.id === id ? { ...note, ...change, modified: Date.now() } : note)))

export const deleteNote = (id: string) => noteStore.set((notes) => notes.filter((note) => note.id !== id))
