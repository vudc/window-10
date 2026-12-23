import { useEffect } from 'react'
import { typeTelex } from '../lib/telex'
import { useSettings } from './settings-context'

const WORD_BEFORE_CARET = /\p{L}*$/u
const TEXT_INPUTS = ['text', 'search', '']

type Field = HTMLInputElement | HTMLTextAreaElement

const isField = (target: EventTarget): target is Field =>
    target instanceof HTMLTextAreaElement || (target instanceof HTMLInputElement && TEXT_INPUTS.includes(target.type))

const wordInField = (field: Field) => {
    const { selectionStart, selectionEnd, value } = field
    if (selectionStart === null || selectionStart !== selectionEnd) return null
    const word = value.slice(0, selectionStart).match(WORD_BEFORE_CARET)[0]
    return { word, select: () => field.setSelectionRange(selectionStart - word.length, selectionStart) }
}

const wordInDocument = () => {
    const selection = document.getSelection()
    const { anchorNode, anchorOffset } = selection
    if (!selection.isCollapsed || anchorNode?.nodeType !== Node.TEXT_NODE) return null
    const word = anchorNode.textContent.slice(0, anchorOffset).match(WORD_BEFORE_CARET)[0]
    return { word, select: () => selection.setBaseAndExtent(anchorNode, anchorOffset - word.length, anchorNode, anchorOffset) }
}

export const useTelex = () => {
    const { settings } = useSettings()
    const enabled = settings.language === 'VIE'

    useEffect(() => {
        if (!enabled) return
        let replacing = false

        const onBeforeInput = (event: InputEvent) => {
            if (replacing || event.isComposing || event.inputType !== 'insertText' || !/^[a-z]$/i.test(event.data ?? '')) return
            const target = event.target as HTMLElement
            const context = isField(target) ? wordInField(target) : target.isContentEditable ? wordInDocument() : null
            if (!context) return
            const next = typeTelex(context.word, event.data)
            if (next === context.word + event.data) return
            event.preventDefault()
            replacing = true
            context.select()
            document.execCommand('insertText', false, next)
            replacing = false
        }

        document.addEventListener('beforeinput', onBeforeInput, true)
        return () => document.removeEventListener('beforeinput', onBeforeInput, true)
    }, [enabled])
}
