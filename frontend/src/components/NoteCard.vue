<script setup>
import { computed } from 'vue'

const props = defineProps({ note: { type: Object, required: true }, busy: Boolean })
const emit = defineEmits(['edit', 'delete'])
const formatter = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })
const preview = computed(() => {
  const lines = props.note.content.split(/\r\n|[\n\r\u2028\u2029]/u)
  const points = [...lines.slice(0, 3).join('\n')]
  return points.length > 160 || lines.length > 3 ? `${points.slice(0, 160).join('')}…` : ''
})
</script>

<template>
  <li class="note-card">
    <article :aria-labelledby="`note-title-${note.id}`">
      <header>
        <h2 :id="`note-title-${note.id}`">{{ note.title }}</h2>
        <time :datetime="note.updated_at">Updated {{ formatter.format(new Date(note.updated_at)) }}</time>
      </header>
      <div class="card-content">
        <p v-if="preview" class="note-text note-preview">{{ preview }}</p>
        <details v-if="preview">
          <summary><span class="expand-label">Read full note</span><span class="collapse-label">Collapse note</span></summary>
          <p class="note-text">{{ note.content }}</p>
        </details>
        <p v-else class="note-text">{{ note.content }}</p>
      </div>
      <div class="card-actions">
        <button type="button" class="button small" :disabled="busy" :aria-label="`Edit ${note.title}`" @click="emit('edit', $event, note)">Edit</button>
        <button type="button" class="button small remove" :disabled="busy" :aria-label="`Delete ${note.title}`" @click="emit('delete', $event, note)">Delete</button>
      </div>
    </article>
  </li>
</template>
