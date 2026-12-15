<script setup>
import { ref } from 'vue'
import { countCodePoints, MAX_CONTENT_CODE_POINTS, MAX_TITLE_CODE_POINTS } from '../../../shared/noteRules.js'

defineProps({
  editing: Boolean, error: Object, busy: Boolean, saving: Boolean, needsRefresh: Boolean, missing: Boolean,
  workspaceReady: Boolean, workspaceLoading: Boolean, workspaceProblem: String,
})
defineEmits(['save', 'cancel', 'refresh', 'convert', 'open-workspace'])
const draft = defineModel('draft', { type: Object })
const dialog = ref(null)
const titleInput = ref(null)
const contentInput = ref(null)

defineExpose({
  show: () => dialog.value.showModal(),
  close: () => dialog.value.close(),
  focusField(field) {
    if (field === 'title') titleInput.value?.focus()
    if (field === 'content') contentInput.value?.focus()
  },
})
</script>

<template>
  <dialog ref="dialog" class="editor-dialog" aria-labelledby="editor-title" @cancel.prevent="$emit('cancel')">
    <form v-if="draft" class="editor-form" novalidate @submit.prevent="$emit('save')">
      <header class="dialog-heading">
        <h2 id="editor-title">{{ editing ? 'Edit note' : 'New note' }}</h2>
        <p>Both fields are required.</p>
      </header>
      <p class="visually-hidden" role="status">{{ workspaceLoading ? 'Opening guest workspace…' : saving ? 'Saving note…' : busy ? 'Refreshing saved notes…' : '' }}</p>
      <div class="editor-scroll">
        <div v-if="!workspaceReady" class="editor-feedback error-message">
          <p v-if="workspaceProblem" role="alert">{{ workspaceProblem }}</p>
          <p class="dialog-hint">Your draft is still here. Reopen the guest workspace to continue. An expired or missing cookie opens a separate workspace.</p>
        </div>
        <div
          v-else-if="needsRefresh || (error && !error.field)"
          class="editor-feedback"
          :class="{ 'error-message': error && !error.field }"
        >
          <p v-if="error && !error.field" role="alert">{{ error.message }}</p>
          <p v-if="needsRefresh" class="dialog-hint">Refresh the saved list before trying this save again.</p>
        </div>
        <div class="field">
          <label for="note-title">Title</label>
          <span id="title-count" class="count">{{ countCodePoints(draft.title.trim()) }} / {{ MAX_TITLE_CODE_POINTS }}</span>
          <input
            id="note-title" name="title" ref="titleInput" v-model="draft.title" type="text" required autofocus
            :readonly="busy" :aria-invalid="error?.field === 'title' || undefined"
            :aria-describedby="error?.field === 'title' ? 'title-count title-error' : 'title-count'"
          />
          <span v-if="error?.field === 'title'" id="title-error" class="field-error" role="alert">{{ error.message }}</span>
        </div>
        <div class="field">
          <label for="note-content">Content</label>
          <span id="content-count" class="count">{{ countCodePoints(draft.content) }} / {{ MAX_CONTENT_CODE_POINTS.toLocaleString('en-GB') }}</span>
          <textarea
            id="note-content" name="content" ref="contentInput" v-model="draft.content" rows="5" required
            :readonly="busy" :aria-invalid="error?.field === 'content' || undefined"
            :aria-describedby="error?.field === 'content' ? 'content-count content-error' : 'content-count'"
          ></textarea>
          <span v-if="error?.field === 'content'" id="content-error" class="field-error" role="alert">{{ error.message }}</span>
        </div>
      </div>
      <div class="dialog-actions">
        <button type="button" class="button" :disabled="busy" @click="$emit('cancel')">Cancel</button>
        <button v-if="!workspaceReady" type="button" class="button primary" :disabled="busy" @click="$emit('open-workspace')">
          {{ workspaceLoading ? 'Opening…' : 'Open guest workspace' }}
        </button>
        <button v-else-if="missing" type="button" class="button primary" :disabled="busy" @click="$emit('convert')">Use draft for a new note</button>
        <button v-else-if="needsRefresh" type="button" class="button primary" :disabled="busy" @click="$emit('refresh')">
          {{ busy ? 'Refreshing…' : 'Refresh saved notes' }}
        </button>
        <button v-else type="submit" class="button primary" :disabled="busy">{{ saving ? 'Saving…' : 'Save note' }}</button>
      </div>
    </form>
  </dialog>
</template>
