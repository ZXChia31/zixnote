import assert from 'node:assert/strict'
import { test } from 'node:test'
import request from 'supertest'
import { createApp } from '../src/app.js'

const note = {
  id: 42, title: 'Hello', content: ' 🌱 ',
  created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
}

function apiWith(results = []) {
  const calls = []
  const api = request(createApp({
    db: { async query(sql, parameters) {
      calls.push({ sql, parameters })
      assert(results.length, 'Unexpected database query')
      const result = results.shift()
      if (result instanceof Error) throw result
      return { rows: result }
    } },
  }))
  return { api, calls }
}

test('checks the table for health and lists notes in deterministic order', async () => {
  const { api, calls } = apiWith([[], [note], []])
  const health = await api.get('/api/health').expect(200, { status: 'ok' })
  assert.equal(health.headers['cache-control'], 'no-store')
  assert.equal(health.headers['x-content-type-options'], 'nosniff')
  assert.equal(health.headers['x-powered-by'], undefined)
  await api.get('/api/notes').expect(200, [note])
  await api.get('/api/notes').expect(200, [])
  assert.match(calls[0].sql, /^SELECT id FROM public\.notes LIMIT 1$/u)
  assert.match(calls[1].sql, /^SELECT id, title, content, created_at, updated_at FROM public\.notes ORDER BY updated_at DESC, id DESC$/u)
})

test('creates, reads, updates and deletes through targeted parameterised SQL', async () => {
  const updated = { ...note, title: 'New title' }
  const { api, calls } = apiWith([[note], [note], [updated], [{ id: 42 }]])
  const created = await api.post('/api/notes').send({ title: ' Hello ', content: note.content })
    .expect(201, note).expect('Location', '/api/notes/42')
  await api.get(created.headers.location).expect(200, note)
  await api.put('/api/notes/42').send({ title: updated.title, content: note.content }).expect(200, updated)
  const deleted = await api.delete('/api/notes/42').expect(204)
  assert.equal(deleted.text, '')
  assert.deepEqual(calls.map(call => call.parameters), [
    ['Hello', note.content], [42], [updated.title, note.content, 42], [42],
  ])
  assert.match(calls[0].sql, /^INSERT INTO public\.notes \(title, content\) VALUES \(\$1, \$2\) RETURNING/u)
  assert.match(calls[1].sql, /WHERE id = \$1$/u)
  assert.match(calls[2].sql, /^UPDATE public\.notes SET title = \$1, content = \$2, updated_at = CURRENT_TIMESTAMP\s+WHERE id = \$3 RETURNING/u)
  assert.match(calls[3].sql, /^DELETE FROM public\.notes WHERE id = \$1 RETURNING id$/u)
})

test('returns NOTE_NOT_FOUND on all three target operations when the row is absent', async () => {
  const { api, calls } = apiWith([[], [], []])
  const results = [
    await api.get('/api/notes/12').expect(404),
    await api.put('/api/notes/12').send({ title: 'a', content: 'b' }).expect(404),
    await api.delete('/api/notes/12').expect(404),
  ]
  assert(results.every(result => result.body.error.code === 'NOTE_NOT_FOUND'))
  assert.deepEqual(calls.map(call => call.parameters), [[12], ['a', 'b', 12], [12]])
})

test('rejects invalid IDs before touching the database', async () => {
  const { api, calls } = apiWith()
  for (const id of ['0', '-1', '1.5', '1e2', '2147483648', '1%0A', '%ZZ']) {
    for (const method of ['get', 'put', 'delete']) {
      const response = await api[method](`/api/notes/${id}`).expect(400)
      assert.equal(response.body.error.code, 'INVALID_ID')
      assert.equal(response.body.error.field, 'id')
    }
  }
  assert.deepEqual(calls, [])
})

test('rejects invalid fields, primitive JSON, empty bodies and malformed JSON without writes', async () => {
  const { api, calls } = apiWith()
  for (const body of ['[]', 'null', '7', '"string"', '', '{"title":"a"}', '{"title":"a","content":"b","id":1}']) {
    const result = await api.post('/api/notes').type('json').send(body).expect(400)
    assert.equal(result.body.error.code, 'VALIDATION_ERROR')
  }
  const update = await api.put('/api/notes/42').send({ title: 'a', content: '\ud800' }).expect(400)
  assert.equal(update.body.error.field, 'content')
  const malformed = await api.post('/api/notes').type('json').send('{"title":').expect(400)
  assert.equal(malformed.body.error.code, 'INVALID_JSON')
  const invalidUtf8 = await api.post('/api/notes').type('json')
    .serialize(() => Buffer.from([0xc3, 0x28])).send({}).expect(400)
  assert.equal(invalidUtf8.body.error.code, 'INVALID_JSON')
  assert.deepEqual(calls, [])
})

test('rejects missing or wrong media types and enforces the byte limit', async () => {
  const { api, calls } = apiWith()
  const wrongType = await api.post('/api/notes').type('text').send('test').expect(415)
  assert.equal(wrongType.body.error.code, 'UNSUPPORTED_MEDIA_TYPE')
  await api.post('/api/notes').expect(415)
  await api.post('/api/notes').set('Content-Type', 'application/json; charset=utf-16le').send('{}').expect(415)
  const large = await api.put('/api/notes/42').send({ title: 'a', content: 'a'.repeat(128 * 1024) }).expect(413)
  assert.equal(large.body.error.code, 'PAYLOAD_TOO_LARGE')
  assert.equal(large.headers['cache-control'], 'no-store')
  assert.deepEqual(calls, [])
})

test('classifies missing database, storage failures, programming errors and unknown routes', async () => {
  const noDatabase = request(createApp())
  assert.equal((await noDatabase.get('/api/health').expect(503)).body.error.code, 'SERVICE_UNAVAILABLE')
  assert.equal((await noDatabase.get('/api/notes').expect(503)).body.error.code, 'SERVICE_UNAVAILABLE')
  assert.equal((await noDatabase.post('/api/notes').send({ title: 'a', content: 'b' }).expect(503)).body.error.code, 'SERVICE_UNAVAILABLE')
  assert.equal((await noDatabase.get('/api/missing').expect(404)).body.error.code, 'ROUTE_NOT_FOUND')
  const { api } = apiWith([
    Object.assign(new Error('internal detail'), { code: '42P01' }),
    Object.assign(new Error('internal detail'), { code: 'ECONNREFUSED' }),
    new Error('Query read timeout'),
    new TypeError('internal detail'),
  ])
  for (const path of ['/api/health', '/api/notes', '/api/notes/42']) {
    const result = await api.get(path).expect(503)
    assert.equal(result.body.error.code, 'SERVICE_UNAVAILABLE')
    assert.doesNotMatch(result.text, /internal detail/u)
  }
  const failure = await api.get('/api/notes').expect(500)
  assert.equal(failure.body.error.code, 'INTERNAL_ERROR')
  assert.equal(failure.headers['cache-control'], 'no-store')
  assert.equal(failure.headers['x-content-type-options'], 'nosniff')
  assert.doesNotMatch(failure.text, /internal detail/u)
})
