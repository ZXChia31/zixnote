const definiteRejections = {
  VALIDATION_ERROR: 400,
  INVALID_JSON: 400,
  INVALID_ID: 400,
  NOTE_NOT_FOUND: 404,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
}

function isTimestamp(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString() === value
}

function isNote(note) {
  return note && Number.isInteger(note.id) && note.id >= 1 && note.id <= 2_147_483_647
    && typeof note.title === 'string' && typeof note.content === 'string'
    && isTimestamp(note.created_at) && isTimestamp(note.updated_at)
}

class NotesApiError extends Error {
  constructor(message, { code, field, uncertain = false } = {}) {
    super(message)
    this.code = code
    this.field = field
    this.uncertain = uncertain
  }
}

export function createNotesApi(fetchRequest = globalThis.fetch, timeoutMs = 20_000) {
  async function send(path, { method = 'GET', body, status, accepts } = {}) {
    const write = method !== 'GET'
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)

    try {
      const response = await fetchRequest(`/api/notes${path}`, {
        method,
        signal: controller.signal,
        headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
      if (response.status === status && status === 204) return

      const contentType = response.headers.get('content-type') ?? ''
      const data = /^application\/json(?:\s*;|$)/iu.test(contentType) ? await response.json() : null
      if (response.status === status && accepts(data, response)) return data

      const error = data?.error
      if (response.status >= 400 && typeof error?.code === 'string' && typeof error.message === 'string') {
        const expectedStatus = definiteRejections[error.code]
        const definite = expectedStatus === response.status && (error.code !== 'NOTE_NOT_FOUND' || path !== '')
        if (definite || expectedStatus === undefined) {
          throw new NotesApiError(error.message, {
            code: error.code,
            field: typeof error.field === 'string' ? error.field : undefined,
            uncertain: write && !definite,
          })
        }
      }
      throw new NotesApiError('Zixnote received an unexpected response.', { uncertain: write })
    } catch (error) {
      if (error instanceof NotesApiError) throw error
      const message = controller.signal.aborted
        ? 'The request took too long.'
        : 'Zixnote could not read a response. Check your connection.'
      throw new NotesApiError(message, { uncertain: write })
    } finally {
      clearTimeout(timer)
    }
  }

  return {
    list: () => send('', {
      status: 200,
      accepts: notes => Array.isArray(notes) && notes.every(isNote)
        && new Set(notes.map(note => note.id)).size === notes.length,
    }),
    get: id => send(`/${id}`, { status: 200, accepts: note => isNote(note) && note.id === id }),
    create: note => send('', {
      method: 'POST', body: note, status: 201,
      accepts: (created, response) => isNote(created) && response.headers.get('location') === `/api/notes/${created.id}`,
    }),
    update: (id, note) => send(`/${id}`, {
      method: 'PUT', body: note, status: 200, accepts: updated => isNote(updated) && updated.id === id,
    }),
    remove: id => send(`/${id}`, { method: 'DELETE', status: 204 }),
  }
}

export const notesApi = createNotesApi()
