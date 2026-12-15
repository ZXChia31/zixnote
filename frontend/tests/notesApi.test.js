import assert from 'node:assert/strict'
import { test } from 'node:test'
import { useNotes } from '../src/composables/useNotes.js'
import { createNotesApi } from '../src/services/notesApi.js'

const note = {
  id: 1, title: 'Note', content: ' 🌱 ',
  created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
}

test('accepts only the expected CRUD statuses and handles an empty 204', async () => {
  const responses = [
    Response.json([note]),
    Response.json(note),
    Response.json(note, { status: 201, headers: { location: '/api/notes/1' } }),
    Response.json(note),
    new Response(null, { status: 204 }),
  ]
  const calls = []
  const api = createNotesApi(async (path, options) => {
    calls.push([path, options.method])
    return responses.shift()
  })
  assert.deepEqual(await api.list(), [note])
  assert.deepEqual(await api.get(1), note)
  assert.deepEqual(await api.create(note), note)
  assert.deepEqual(await api.update(1, note), note)
  assert.equal(await api.remove(1), undefined)
  assert.deepEqual(calls, [
    ['/api/notes', 'GET'], ['/api/notes/1', 'GET'], ['/api/notes', 'POST'],
    ['/api/notes/1', 'PUT'], ['/api/notes/1', 'DELETE'],
  ])
})

test('rejects HTML, malformed JSON, wrong statuses and inconsistent successful records', async () => {
  for (const response of [
    new Response('<html></html>', { headers: { 'content-type': 'text/html' } }),
    new Response('{', { status: 201, headers: { 'content-type': 'application/json' } }),
    Response.json(note, { status: 200 }),
    Response.json({ ...note, id: '1' }, { status: 201, headers: { location: '/api/notes/1' } }),
    Response.json(note, { status: 201, headers: { location: '/api/notes/2' } }),
  ]) {
    const api = createNotesApi(async () => response)
    await assert.rejects(api.create(note), { uncertain: true })
  }
  const list = createNotesApi(async () => Response.json([{ ...note, updated_at: 'yesterday' }]))
  await assert.rejects(list.list(), { uncertain: false })
  const update = createNotesApi(async () => Response.json({ ...note, id: 2 }))
  await assert.rejects(update.update(1, note), { uncertain: true })
})

test('preserves controlled rejections and treats infrastructure or storage write failures as uncertain', async () => {
  const validation = createNotesApi(async () => Response.json({
    error: { code: 'VALIDATION_ERROR', message: 'A title is required.', field: 'title' },
  }, { status: 400 }))
  await assert.rejects(validation.create(note), { code: 'VALIDATION_ERROR', field: 'title', uncertain: false })
  const unavailable = createNotesApi(async () => Response.json({
    error: { code: 'SERVICE_UNAVAILABLE', message: 'Storage is unavailable.' },
  }, { status: 503 }))
  await assert.rejects(unavailable.create(note), { code: 'SERVICE_UNAVAILABLE', uncertain: true })
  const network = createNotesApi(async () => { throw new TypeError('network failed') })
  await assert.rejects(network.list(), { uncertain: false })
  await assert.rejects(network.remove(1), { uncertain: true })
})

test('aborts a timed-out write without issuing a retry', async () => {
  let calls = 0
  const api = createNotesApi(async (_path, { signal }) => new Promise((_resolve, reject) => {
    calls += 1
    signal.addEventListener('abort', () => reject(signal.reason), { once: true })
  }), 10)
  await assert.rejects(api.create(note), { message: 'The request took too long.', uncertain: true })
  assert.equal(calls, 1)
})

test('treats a missing note as definite only for a matching item response', async () => {
  const body = { error: { code: 'NOTE_NOT_FOUND', message: 'This note no longer exists.' } }
  const wrongStatus = createNotesApi(async () => Response.json(body, { status: 503 }))
  await assert.rejects(wrongStatus.remove(1), { code: undefined, uncertain: true })
  const missing = createNotesApi(async () => Response.json(body, { status: 404 }))
  await assert.rejects(missing.create(note), { code: undefined, uncertain: true })
  await assert.rejects(missing.remove(1), { code: 'NOTE_NOT_FOUND', uncertain: false })
})

test('keeps confirmed missing notes out of the list even when the next refresh fails', async () => {
  const other = { ...note, id: 2 }
  for (const method of ['PUT', 'DELETE']) {
    const responses = [
      Response.json([note, other]),
      Response.json({ error: { code: 'NOTE_NOT_FOUND', message: 'This note no longer exists.' } }, { status: 404 }),
      new Response(null, { status: 503 }),
    ]
    const state = useNotes(createNotesApi(async () => responses.shift()))
    assert.equal(await state.refresh(), true)
    const write = method === 'PUT' ? state.save(1, note) : state.remove(1)
    await assert.rejects(write, { code: 'NOTE_NOT_FOUND', uncertain: false })
    assert.equal(await state.refresh(), false)
    assert.deepEqual(state.notes.value, [other])
  }
})

test('retains the last loaded notes when a delete outcome and subsequent refresh both fail', async () => {
  const responses = [
    Response.json([note]),
    Response.json({ error: { code: 'NOTE_NOT_FOUND', message: 'This note no longer exists.' } }, { status: 503 }),
    new Response(null, { status: 503 }),
  ]
  const state = useNotes(createNotesApi(async () => responses.shift()))
  assert.equal(await state.refresh(), true)
  await assert.rejects(state.remove(1), { uncertain: true })
  assert.equal(await state.refresh(), false)
  assert.deepEqual(state.notes.value, [note])
})
