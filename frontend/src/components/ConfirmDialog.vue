<script setup>
import { ref } from 'vue'

defineProps({ note: Object, error: String, busy: Boolean, deleting: Boolean, needsRefresh: Boolean })
defineEmits(['cancel', 'confirm', 'refresh'])
const dialog = ref(null)
defineExpose({ show: () => dialog.value.showModal(), close: () => dialog.value.close() })
</script>

<template>
  <dialog ref="dialog" class="confirm-dialog" aria-labelledby="delete-title" aria-describedby="delete-description" @cancel.prevent="$emit('cancel')">
    <div v-if="note" class="dialog-body">
      <h2 id="delete-title">Delete note?</h2>
      <p id="delete-description">Delete <strong>{{ note.title }}</strong> from this workspace? This cannot be undone.</p>
      <p class="visually-hidden" role="status">{{ deleting ? 'Deleting note…' : busy ? 'Refreshing saved notes…' : '' }}</p>
      <p v-if="error" class="error-message" role="alert">{{ error }}</p>
      <div class="dialog-actions">
        <button type="button" class="button" autofocus :disabled="busy" @click="$emit('cancel')">Cancel</button>
        <button v-if="needsRefresh" type="button" class="button primary" :disabled="busy" @click="$emit('refresh')">
          {{ busy ? 'Refreshing…' : 'Refresh saved notes' }}
        </button>
        <button v-else type="button" class="button destructive" :disabled="busy" @click="$emit('confirm')">{{ deleting ? 'Deleting…' : 'Delete note' }}</button>
      </div>
    </div>
  </dialog>
</template>
