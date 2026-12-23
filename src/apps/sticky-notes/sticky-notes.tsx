import { useState } from 'react'
import Glyph from '../../components/glyph'
import { createNote, deleteNote, NOTE_COLORS, Note, noteStore, updateNote } from '../../lib/notes'
import { AppProps } from '../../system/apps'
import { useShell } from '../../system/shell-context'
import { useWindows, useWindowsApi, useWindowTitle } from '../../system/windows-context'
import styles from './sticky-notes.module.scss'

const APP_ID = 'sticky-notes'

const NoteView = ({ windowId, note }: { windowId: string; note: Note }) => {
    const { launch, requestClose } = useWindowsApi()
    const { ask } = useShell()
    useWindowTitle(windowId, note.text.trim().split('\n')[0].slice(0, 40) || 'New note')

    const remove = async () => {
        if (note.text.trim()) {
            const answer = await ask({ title: 'Sticky Notes', message: 'Delete this note?', tone: 'question', buttons: ['Delete', 'Keep'] })
            if (answer !== 'Delete') return
        }
        await requestClose(windowId)
        deleteNote(note.id)
    }

    return (
        <div className={styles.note} style={{ background: note.color }}>
            <textarea
                autoFocus
                data-autofocus
                aria-label="Note"
                placeholder="Take a note..."
                value={note.text}
                onChange={(event) => updateNote(note.id, { text: event.target.value })}
            />
            <footer>
                {NOTE_COLORS.map((color) => (
                    <button
                        key={color}
                        className={styles.color}
                        style={{ background: color }}
                        aria-label={`Note color ${color}`}
                        aria-pressed={note.color === color}
                        onClick={() => updateNote(note.id, { color })}
                    />
                ))}
                <span style={{ flex: 1 }} />
                <button className={styles.icon} aria-label="New note" onClick={() => launch(APP_ID, { noteId: createNote() })}>
                    <Glyph name="plus" />
                </button>
                <button className={styles.icon} aria-label="Delete note" onClick={remove}>
                    <Glyph name="trash" />
                </button>
            </footer>
        </div>
    )
}

const NoteList = () => {
    const notes = noteStore.use()
    const { windows } = useWindows()
    const { launch, dispatch } = useWindowsApi()
    const [query, setQuery] = useState('')
    const visible = notes.filter((note) => note.text.toLowerCase().includes(query.trim().toLowerCase()))

    const open = (id: string) => {
        const existing = windows.find((item) => item.payload.noteId === id && !item.closing)
        if (existing) dispatch({ type: 'focus', id: existing.id })
        else launch(APP_ID, { noteId: id })
    }

    return (
        <div className={styles.list}>
            <header>
                <input
                    data-autofocus
                    aria-label="Search notes"
                    placeholder="Search..."
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                />
                <button className={styles.icon} aria-label="New note" onClick={() => open(createNote())}>
                    <Glyph name="plus" />
                </button>
            </header>
            <div className={styles.items}>
                {visible.length === 0 && <p className={styles.empty}>{query ? 'No matching notes.' : 'Tap the plus to create a note.'}</p>}
                {visible.map((note) => (
                    <button key={note.id} className={styles.item} style={{ background: note.color }} onClick={() => open(note.id)}>
                        <small>{new Date(note.modified).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</small>
                        <p>{note.text || 'Empty note'}</p>
                    </button>
                ))}
            </div>
        </div>
    )
}

const StickyNotes = ({ windowId, payload }: AppProps) => {
    const note = noteStore.use().find((item) => item.id === payload.noteId)
    return note ? <NoteView windowId={windowId} note={note} /> : <NoteList />
}

export default StickyNotes
