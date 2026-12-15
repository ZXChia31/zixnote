<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { validateNote } from '../../shared/noteRules.js'
import ConfirmDialog from './components/ConfirmDialog.vue'
import NoteCard from './components/NoteCard.vue'
import NoteEditor from './components/NoteEditor.vue'
import { useNotes } from './composables/useNotes.js'

const { notes, loaded, problem, loading, mutating, busy, refresh, save, remove } = useNotes()
const newButton = ref(null)
const editor = ref(null)
const confirmation = ref(null)
const announcement = ref('')
const draft = ref(null)
const editingId = ref(null)
const editorError = ref(null)
const saveAsNew = ref(false)
const creationNeedsRefresh = ref(false)
const updateNeedsRefresh = ref(false)
const deleting = ref(null)
const deleteError = ref('')
const deleteNeedsRefresh = ref(false)
const editorNeedsRefresh = computed(() => editingId.value === null
  ? creationNeedsRefresh.value
  : updateNeedsRefresh.value)

const original = ref(null)
let editorOpener
let deleteOpener
const dirty = computed(() => draft.value !== null
  && (draft.value.title !== original.value.title || draft.value.content !== original.value.content))

function warnOnExit(event) {
  event.preventDefault()
}

watch(dirty, changed => {
  if (changed) window.addEventListener('beforeunload', warnOnExit)
  else window.removeEventListener('beforeunload', warnOnExit)
})
onBeforeUnmount(() => window.removeEventListener('beforeunload', warnOnExit))

async function refreshCollection() {
  const success = await refresh()
  if (success) creationNeedsRefresh.value = false
  return success
}

onMounted(refreshCollection)

async function focusAfterDialog(opener) {
  await nextTick()
  const destination = opener?.isConnected && !opener.disabled ? opener : newButton.value
  destination?.focus()
}

async function openEditor(event, note) {
  if (busy.value) return
  announcement.value = ''
  editorOpener = event.currentTarget
  editingId.value = note?.id ?? null
  original.value = { title: note?.title ?? '', content: note?.content ?? '' }
  draft.value = { ...original.value }
  editorError.value = null
  saveAsNew.value = false
  updateNeedsRefresh.value = false
  await nextTick()
  editor.value.show()
}

function closeEditor() {
  editor.value.close()
  draft.value = null
  void focusAfterDialog(editorOpener)
}

function cancelEditor() {
  if (busy.value) return
  if (!dirty.value || window.confirm('Discard your unsaved changes?')) closeEditor()
}

async function showEditorError(error) {
  const field = ['title', 'content'].includes(error.field) ? error.field : undefined
  editorError.value = { message: error.message, field }
  if (field) {
    await nextTick()
    editor.value?.focusField(field)
  }
}

async function refreshForEditor() {
  if (!await refreshCollection()) {
    editorError.value = { message: problem.value }
    return
  }
  updateNeedsRefresh.value = false
  saveAsNew.value = editingId.value !== null && !notes.value.some(note => note.id === editingId.value)
  const result = validateNote(draft.value)
  const matches = result.value && notes.value.some(note =>
    (editingId.value === null || note.id === editingId.value)
    && note.title === result.value.title && note.content === result.value.content)
  let message = 'Notes refreshed. No saved note matches this draft.'
  if (saveAsNew.value) message = 'This note no longer exists. Your draft is still here.'
  else if (matches) message = editingId.value === null
    ? 'A saved note already matches this draft. Saving again will create another note.'
    : 'Notes refreshed. A saved note already matches this draft.'
  editorError.value = { message }
}

function convertDraft() {
  editingId.value = null
  original.value = { title: '', content: '' }
  saveAsNew.value = false
  editorError.value = null
}

async function submit() {
  if (busy.value || editorNeedsRefresh.value || saveAsNew.value || !draft.value) return
  const result = validateNote(draft.value)
  if (result.error) {
    await showEditorError(result.error)
    return
  }
  editorError.value = null
  const id = editingId.value
  try {
    await save(id, result.value)
    announcement.value = id === null ? 'Note created.' : 'Note updated.'
    if (!loaded.value) await refreshCollection()
    closeEditor()
  } catch (error) {
    if (error.uncertain) {
      if (id === null) creationNeedsRefresh.value = true
      else updateNeedsRefresh.value = true
      await showEditorError({ message: `${error.message} The save could not be confirmed. Your draft is still here.` })
    } else if (id !== null && error.code === 'NOTE_NOT_FOUND') {
      saveAsNew.value = true
      await refreshCollection()
      await showEditorError({ message: 'This note no longer exists. Your draft is still here.' })
    } else {
      await showEditorError(error)
    }
  }
}

async function openDelete(event, note) {
  if (busy.value) return
  announcement.value = ''
  deleteOpener = event.currentTarget
  deleting.value = note
  deleteError.value = ''
  deleteNeedsRefresh.value = false
  await nextTick()
  confirmation.value.show()
}

function closeDelete(restore = true) {
  confirmation.value.close()
  deleting.value = null
  void focusAfterDialog(restore ? deleteOpener : null)
}

async function refreshForDelete() {
  if (!await refreshCollection()) {
    deleteError.value = problem.value
    return
  }
  const refreshedNote = notes.value.find(note => note.id === deleting.value.id)
  if (!refreshedNote) {
    closeDelete(false)
    announcement.value = 'The note is no longer in the saved list.'
  } else {
    deleting.value = refreshedNote
    deleteNeedsRefresh.value = false
    deleteError.value = 'The note is still in the saved list. You can confirm deletion again.'
  }
}

async function confirmDelete() {
  if (busy.value || deleteNeedsRefresh.value || !deleting.value) return
  deleteError.value = ''
  try {
    await remove(deleting.value.id)
    closeDelete(false)
    announcement.value = 'Note deleted.'
  } catch (error) {
    if (error.uncertain) {
      deleteNeedsRefresh.value = true
      deleteError.value = `${error.message} Deletion could not be confirmed. Refresh notes to check.`
    } else if (error.code === 'NOTE_NOT_FOUND') {
      await refreshCollection()
      closeDelete(false)
      announcement.value = 'The note no longer exists.'
    } else {
      deleteError.value = error.message
    }
  }
}
</script>

<template>
  <header class="site-header">
    <div class="shell brand"><span class="brand-mark" aria-hidden="true">Z</span> Zixnote</div>
  </header>

  <main class="shell">
    <p class="demo-notice"><strong>Shared public demo.</strong> Anyone using this app can view, edit or delete shared notes. Use sample content only.</p>

    <div class="page-heading">
      <div>
        <h1>Notes</h1>
        <p v-if="loaded" class="note-count">{{ notes.length }} {{ notes.length === 1 ? 'note' : 'notes' }}</p>
      </div>
      <div class="actions">
        <button type="button" class="button" :disabled="busy" @click="refreshCollection">Refresh</button>
        <button ref="newButton" type="button" class="button primary" :disabled="busy" @click="openEditor($event)">
          <span aria-hidden="true">+</span> New note
        </button>
      </div>
    </div>

    <p role="status" class="visually-hidden">{{ announcement }}</p>
    <p v-if="loading" role="status" class="load-message">{{ loaded ? 'Refreshing notes…' : 'Loading notes…' }}</p>
    <p v-if="problem" role="alert" class="error-message">
      {{ loaded ? 'Could not refresh saved notes.' : 'Could not load saved notes.' }} {{ problem }}
    </p>
    <ul v-if="notes.length" class="note-grid" aria-label="Saved notes">
      <NoteCard v-for="note in notes" :key="note.id" :note="note" :busy="busy" @edit="openEditor" @delete="openDelete" />
    </ul>
    <section v-else-if="loaded && !loading && !problem" class="empty-state">
      <h2>No notes yet</h2>
      <p>Create a note to add it to the shared list.</p>
    </section>
  </main>

  <NoteEditor
    ref="editor"
    v-model:draft="draft"
    :editing="editingId !== null"
    :error="editorError"
    :busy="busy"
    :saving="mutating"
    :needs-refresh="editorNeedsRefresh"
    :missing="saveAsNew"
    @cancel="cancelEditor"
    @save="submit"
    @refresh="refreshForEditor"
    @convert="convertDraft"
  />
  <ConfirmDialog
    ref="confirmation"
    :note="deleting"
    :error="deleteError"
    :busy="busy"
    :deleting="mutating"
    :needs-refresh="deleteNeedsRefresh"
    @cancel="!busy && closeDelete()"
    @confirm="confirmDelete"
    @refresh="refreshForDelete"
  />
</template>
