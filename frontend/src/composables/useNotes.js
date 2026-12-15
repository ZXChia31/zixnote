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
  const workspaceLoading = ref(false)
  const workspaceReady = ref(false)
  const workspaceProblem = ref('')
  const workspaceVersion = ref(0)
  const busy = computed(() => workspaceLoading.value || loading.value || mutating.value)
  let context
  let initialising

  async function openWorkspace() {
    try {
      const workspace = await api.bootstrap()
      if (context !== workspace.context) workspaceVersion.value++
      context = workspace.context
      workspaceReady.value = true
      return true
    } catch (error) {
      workspaceProblem.value = error.message
      return false
    }
  }

  function initialiseWorkspace() {
    if (initialising) return initialising
    if (workspaceReady.value) return Promise.resolve(true)
    workspaceLoading.value = true
    workspaceProblem.value = ''
    initialising = openWorkspace().finally(() => {
      workspaceLoading.value = false
      initialising = undefined
    })
    return initialising
  }

  function loseWorkspace(error) {
    if (error.uncertain || !['WORKSPACE_REQUIRED', 'WORKSPACE_CHANGED'].includes(error.code)) return
    notes.value = []
    loaded.value = false
    problem.value = ''
    workspaceProblem.value = error.message
    workspaceReady.value = false
  }

  function forget(id) {
    notes.value = notes.value.filter(note => note.id !== id)
  }

  async function refresh() {
    if (busy.value || !workspaceReady.value) return false
    loading.value = true
    problem.value = ''
    try {
      notes.value = (await api.list(context)).sort(newestFirst)
      loaded.value = true
      return true
    } catch (error) {
      problem.value = error.message
      loseWorkspace(error)
      return false
    } finally {
      loading.value = false
    }
  }

  async function save(id, draft) {
    if (!workspaceReady.value || busy.value) throw new Error('The guest workspace is not ready for a save.')
    mutating.value = true
    try {
      const confirmed = id === null ? await api.create(draft, context) : await api.update(id, draft, context)
      notes.value = [...notes.value.filter(note => note.id !== confirmed.id), confirmed].sort(newestFirst)
      return confirmed
    } catch (error) {
      loseWorkspace(error)
      if (id !== null && error.code === 'NOTE_NOT_FOUND' && !error.uncertain) forget(id)
      throw error
    } finally {
      mutating.value = false
    }
  }

  async function remove(id) {
    if (!workspaceReady.value || busy.value) throw new Error('The guest workspace is not ready for deletion.')
    mutating.value = true
    try {
      await api.remove(id, context)
      forget(id)
    } catch (error) {
      loseWorkspace(error)
      if (error.code === 'NOTE_NOT_FOUND' && !error.uncertain) forget(id)
      throw error
    } finally {
      mutating.value = false
    }
  }

  return {
    notes, loaded, problem, loading, mutating, busy, refresh, save, remove,
    workspaceLoading, workspaceReady, workspaceProblem, workspaceVersion, initialiseWorkspace,
  }
}
