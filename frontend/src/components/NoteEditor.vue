<script setup>
import { ref } from 'vue'
import { countCodePoints, MAX_CONTENT_CODE_POINTS, MAX_TITLE_CODE_POINTS } from '../../../shared/noteRules.js'

defineProps({ editing: Boolean, error: Object, busy: Boolean, saving: Boolean, needsRefresh: Boolean, missing: Boolean })
defineEmits(['save', 'cancel', 'refresh', 'convert'])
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
  <dialog ref="dialog" aria-labelledby="editor-title" @cancel.prevent="$emit('cancel')">
    <form v-if="draft" class="dialog-body" @submit.prevent="$emit('save')">
      <h2 id="editor-title">{{ editing ? 'Edit note' : 'New note' }}</h2>
      <p v-if="needsRefresh" class="dialog-hint">Refresh the saved list before trying this save again.</p>
      <p v-if="error && !error.field" class="error-message" role="alert">{{ error.message }}</p>
      <div class="field">
        <label for="note-title">Title</label>
        <input
          id="note-title" ref="titleInput" v-model="draft.title" type="text" autofocus
          :readonly="busy" :aria-invalid="error?.field === 'title' || undefined"
          :aria-describedby="error?.field === 'title' ? 'title-count title-error' : 'title-count'"
        />
        <span id="title-count" class="count">{{ countCodePoints(draft.title.trim()) }} / {{ MAX_TITLE_CODE_POINTS }}</span>
        <span v-if="error?.field === 'title'" id="title-error" class="field-error" role="alert">{{ error.message }}</span>
      </div>
      <div class="field">
        <label for="note-content">Content</label>
        <textarea
          id="note-content" ref="contentInput" v-model="draft.content" rows="7"
          :readonly="busy" :aria-invalid="error?.field === 'content' || undefined"
          :aria-describedby="error?.field === 'content' ? 'content-count content-error' : 'content-count'"
        ></textarea>
        <span id="content-count" class="count">{{ countCodePoints(draft.content) }} / {{ MAX_CONTENT_CODE_POINTS.toLocaleString('en-GB') }}</span>
        <span v-if="error?.field === 'content'" id="content-error" class="field-error" role="alert">{{ error.message }}</span>
      </div>
      <div class="dialog-actions">
        <button type="button" class="button" :disabled="busy" @click="$emit('cancel')">Cancel</button>
        <button v-if="needsRefresh" type="button" class="button primary" :disabled="busy" @click="$emit('refresh')">Refresh saved notes</button>
        <button v-else-if="missing" type="button" class="button primary" :disabled="busy" @click="$emit('convert')">Use draft for a new note</button>
        <button v-else type="submit" class="button primary" :disabled="busy">{{ saving ? 'Saving…' : 'Save note' }}</button>
      </div>
    </form>
  </dialog>
</template>
