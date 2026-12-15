<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { validateNote } from '../../shared/noteRules.js'
import brandMark from './assets/zixnote.svg'
import ConfirmDialog from './components/ConfirmDialog.vue'
import NoteCard from './components/NoteCard.vue'
import NoteEditor from './components/NoteEditor.vue'
import { useNotes } from './composables/useNotes.js'

const {
  notes, loaded, problem, loading, mutating, busy, refresh, save, remove,
  workspaceLoading, workspaceReady, workspaceProblem, workspaceVersion, initialiseWorkspace,
} = useNotes()
const newButton = ref(null)
const workspaceButton = ref(null)
const editor = ref(null)
const confirmation = ref(null)
const announcement = ref('')
const draft = ref(null)
const editingId = ref(null)
const draftVersion = ref(0)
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
const draftFromOtherWorkspace = computed(() => draft.value !== null && draftVersion.value !== workspaceVersion.value)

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

async function startWorkspace() {
  if (busy.value || workspaceReady.value) return
  const previousVersion = workspaceVersion.value
  if (!await initialiseWorkspace()) return
  if (previousVersion && workspaceVersion.value !== previousVersion) {
    creationNeedsRefresh.value = false
    updateNeedsRefresh.value = false
  }
  if (draft.value) {
    if (editorNeedsRefresh.value && !draftFromOtherWorkspace.value) {
      await refreshForEditor()
      return
    }
    editorError.value = { message: draftFromOtherWorkspace.value
      ? 'This is a different workspace. Your draft is still here. Choose to use it as a new note before saving.'
      : 'Your workspace reopened. Your draft is still here.' }
  }
  await refreshCollection()
}

onMounted(startWorkspace)
watch(workspaceReady, ready => {
  if (ready) return
  if (deleting.value) closeDelete(false)
  else if (!draft.value) void focusAfterDialog(null)
})

async function focusAfterDialog(opener) {
  await nextTick()
  const destination = opener?.isConnected && !opener.disabled ? opener : newButton.value ?? workspaceButton.value
  destination?.focus()
}

async function openEditor(event, note) {
  if (busy.value || !workspaceReady.value) return
  announcement.value = ''
  editorOpener = event.currentTarget
  editingId.value = note?.id ?? null
  draftVersion.value = workspaceVersion.value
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
  if (busy.value || !workspaceReady.value) return
  draftVersion.value = workspaceVersion.value
  editingId.value = null
  original.value = { title: '', content: '' }
  saveAsNew.value = false
  editorError.value = null
}

async function submit() {
  if (busy.value || !workspaceReady.value || editorNeedsRefresh.value || saveAsNew.value
      || draftFromOtherWorkspace.value || !draft.value) return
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
  if (busy.value || !workspaceReady.value) return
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
  if (busy.value || !workspaceReady.value || deleteNeedsRefresh.value || !deleting.value) return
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
      if (deleting.value) closeDelete(false)
      announcement.value = 'The note no longer exists.'
    } else {
      deleteError.value = error.message
    }
  }
}
</script>

<template>
  <header class="site-header">
    <div class="shell brand">
      <img :src="brandMark" width="36" height="36" alt="" />
      <span>Zixnote</span>
    </div>
  </header>

  <main class="shell workspace">
    <section class="workspace-intro" aria-labelledby="workspace-title">
      <div class="page-heading">
        <div class="page-copy">
          <p class="eyebrow">Guest workspace</p>
          <h1 id="workspace-title">Your notes.</h1>
          <p class="workspace-description">A space for ideas, everyday lists and quick drafts.</p>
        </div>
        <div v-if="workspaceReady" class="actions">
          <button type="button" class="button" :disabled="busy" @click="refreshCollection">
            <svg class="button-icon" aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M16.5 4.5v4h-4m4-.2A6.8 6.8 0 1 0 17 12" />
            </svg>
            Refresh
          </button>
          <button ref="newButton" type="button" class="button primary" :disabled="busy" @click="openEditor($event)">
            <svg class="button-icon" aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
              <path d="M10 4.5v11m-5.5-5.5h11" />
            </svg>
            New note
          </button>
        </div>
        <button v-else ref="workspaceButton" type="button" class="button primary" :disabled="busy" @click="startWorkspace">
          {{ workspaceLoading ? 'Opening…' : 'Open guest workspace' }}
        </button>
      </div>
      <p class="workspace-note">Notes are linked to this browser. Clearing site cookies may remove access. Other browsers and devices open separate workspaces.</p>
    </section>

    <p v-if="loaded" class="note-count">{{ notes.length }} {{ notes.length === 1 ? 'note' : 'notes' }}</p>
    <p role="status" class="visually-hidden">{{ announcement }}</p>
    <p v-if="workspaceLoading" role="status" class="load-message">Opening guest workspace…</p>
    <p v-else-if="workspaceProblem" role="alert" class="error-message">{{ workspaceProblem }}</p>
    <p v-if="loading" role="status" class="load-message">{{ loaded ? 'Refreshing notes…' : 'Loading notes…' }}</p>
    <p v-if="problem" role="alert" class="error-message">
      {{ loaded ? 'Could not refresh saved notes.' : 'Could not load saved notes.' }} {{ problem }}
    </p>
    <ul v-if="notes.length" class="note-grid" aria-label="Saved notes">
      <NoteCard v-for="note in notes" :key="note.id" :note="note" :busy="busy" @edit="openEditor" @delete="openDelete" />
    </ul>
    <section v-else-if="loaded && !loading && !problem" class="empty-state">
      <svg class="empty-icon" aria-hidden="true" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 5.5h12l6 6v19H9a2 2 0 0 1-2-2v-21a2 2 0 0 1 2-2Z" />
        <path d="M21 5.5v6h6m-15 6h10m-10 5h7" />
      </svg>
      <div>
        <h2>No notes yet</h2>
        <p>Create your first note to get started.</p>
        <button type="button" class="button primary" @click="openEditor($event)">New note</button>
      </div>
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
    :missing="saveAsNew || draftFromOtherWorkspace"
    :workspace-ready="workspaceReady"
    :workspace-loading="workspaceLoading"
    :workspace-problem="workspaceProblem"
    @cancel="cancelEditor"
    @save="submit"
    @refresh="refreshForEditor"
    @convert="convertDraft"
    @open-workspace="startWorkspace"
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
