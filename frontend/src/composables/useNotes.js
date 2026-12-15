import { computed, ref } from 'vue'
import { notesApi } from '../services/notesApi.js'

function newestFirst(a, b) {
  return Date.parse(b.updated_at) - Date.parse(a.updated_at) || b.id - a.id
}

export function useNotes(api = notesApi) {
  const notes = ref([])
  const loaded = ref(false)
  const problem = ref('')
  const loading = ref(false)
  const mutating = ref(false)
  const busy = computed(() => loading.value || mutating.value)

  function forget(id) {
    notes.value = notes.value.filter(note => note.id !== id)
  }

  async function refresh() {
    if (busy.value) return false
    loading.value = true
    problem.value = ''
    try {
      notes.value = (await api.list()).sort(newestFirst)
      loaded.value = true
      return true
    } catch (error) {
      problem.value = error.message
      return false
    } finally {
      loading.value = false
    }
  }

  async function save(id, draft) {
    mutating.value = true
    try {
      const confirmed = id === null ? await api.create(draft) : await api.update(id, draft)
      notes.value = [...notes.value.filter(note => note.id !== confirmed.id), confirmed].sort(newestFirst)
      return confirmed
    } catch (error) {
      if (id !== null && error.code === 'NOTE_NOT_FOUND' && !error.uncertain) forget(id)
      throw error
    } finally {
      mutating.value = false
    }
  }

  async function remove(id) {
    mutating.value = true
    try {
      await api.remove(id)
      forget(id)
    } catch (error) {
      if (error.code === 'NOTE_NOT_FOUND' && !error.uncertain) forget(id)
      throw error
    } finally {
      mutating.value = false
    }
  }

  return { notes, loaded, problem, loading, mutating, busy, refresh, save, remove }
}
