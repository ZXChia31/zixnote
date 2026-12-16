import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import request from 'supertest'
import { createApp } from '../src/app.js'

const note = {
  id: 42, title: 'Hello', content: ' 🌱 ',
  created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
}

const origin = 'http://127.0.0.1:3000'
const workspaceId = '11111111-1111-4111-8111-111111111111'
const fixtureToken = Buffer.alloc(32, 17).toString('base64url')
const fixtureHash = createHash('sha256').update(fixtureToken).digest()
const fixtureContext = createHash('sha256').update(`zixnote:workspace:${workspaceId}`).digest('base64url')
const fixtureHeaders = { Origin: origin, Cookie: `zixnote-guest-local=${fixtureToken}`, 'X-Zixnote-Workspace-Context': fixtureContext }

function scoped(http, headers = fixtureHeaders) {
  return Object.fromEntries(['get', 'post', 'put', 'delete'].map(method => [method, path => http[method](path).set(headers)]))
}

function apiWith(results = []) {
  const calls = []
  const http = request(createApp({
    db: { async query(sql, parameters) {
      if (sql.startsWith('SELECT id FROM public.guest_workspaces')) {
        assert.match(sql, /WHERE token_hash = \$1 AND expires_at > CURRENT_TIMESTAMP$/u)
        assert.deepEqual(parameters, [fixtureHash])
        return { rows: [{ id: workspaceId }] }
      }
      calls.push({ sql, parameters })
      assert(results.length, 'Unexpected database query')
      const result = results.shift()
      if (result instanceof Error) throw result
      return { rows: result }
    } },
  }))
  return { api: scoped(http), calls }
}

test('checks the table for health and lists notes in deterministic order', async () => {
  const { api, calls } = apiWith([[], [note], []])
  const health = await api.get('/api/health').expect(200, { status: 'ok' })
  assert.equal(health.headers['cache-control'], 'no-store')
  assert.equal(health.headers['x-content-type-options'], 'nosniff')
  assert.equal(health.headers['x-powered-by'], undefined)
  await api.get('/api/notes').expect(200, [note])
  await api.get('/api/notes').expect(200, [])
  assert.match(calls[0].sql, /FROM public\.guest_workspaces g CROSS JOIN public\.workspace_notes n LIMIT 0$/u)
  assert.match(calls[1].sql, /^SELECT id, title, content, created_at, updated_at FROM public\.workspace_notes WHERE workspace_id = \$1 ORDER BY updated_at DESC, id DESC$/u)
  assert.deepEqual(calls[1].parameters, [workspaceId])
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
    [workspaceId, 'Hello', note.content], [42, workspaceId], [updated.title, note.content, 42, workspaceId], [42, workspaceId],
  ])
  assert.match(calls[0].sql, /^INSERT INTO public\.workspace_notes \(workspace_id, title, content\) VALUES \(\$1, \$2, \$3\) RETURNING/u)
  assert.match(calls[1].sql, /WHERE id = \$1 AND workspace_id = \$2$/u)
  assert.match(calls[2].sql, /^UPDATE public\.workspace_notes SET title = \$1, content = \$2, updated_at = CURRENT_TIMESTAMP\s+WHERE id = \$3 AND workspace_id = \$4 RETURNING/u)
  assert.match(calls[3].sql, /^DELETE FROM public\.workspace_notes WHERE id = \$1 AND workspace_id = \$2 RETURNING id$/u)
})

test('returns NOTE_NOT_FOUND on all three target operations when the row is absent', async () => {
  const { api, calls } = apiWith([[], [], []])
  const results = [
    await api.get('/api/notes/12').expect(404),
    await api.put('/api/notes/12').send({ title: 'a', content: 'b' }).expect(404),
    await api.delete('/api/notes/12').expect(404),
  ]
  assert(results.every(result => result.body.error.code === 'NOTE_NOT_FOUND'))
  assert.deepEqual(calls.map(call => call.parameters), [[12, workspaceId], ['a', 'b', 12, workspaceId], [12, workspaceId]])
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
  for (const body of ['[]', 'null', '7', '"string"', '', '{"title":"a"}', '{"title":"a","content":"b","id":1}', '{"title":"a","content":"b","workspaceId":"another"}']) {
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
  await api.delete('/api/notes/1').type('text').send('unexpected').expect(415)
  const large = await api.put('/api/notes/42').send({ title: 'a', content: 'a'.repeat(128 * 1024) }).expect(413)
  assert.equal(large.body.error.code, 'PAYLOAD_TOO_LARGE')
  assert.equal(large.headers['cache-control'], 'no-store')
  assert.deepEqual(calls, [])
})

test('classifies missing database, storage failures, programming errors and unknown routes', async () => {
  const noDatabase = scoped(request(createApp()))
  assert.equal((await noDatabase.get('/api/health').expect(503)).body.error.code, 'SERVICE_UNAVAILABLE')
  assert.equal((await noDatabase.get('/api/notes').expect(503)).body.error.code, 'SERVICE_UNAVAILABLE')
  assert.equal((await noDatabase.post('/api/notes').send({ title: 'a', content: 'b' }).expect(503)).body.error.code, 'SERVICE_UNAVAILABLE')
  assert.equal((await noDatabase.post('/api/workspace').send({}).expect(503)).body.error.code, 'SERVICE_UNAVAILABLE')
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

function guestStore() {
  const sessions = new Map()
  const stored = new Map()
  const expires = new Date('2099-04-01T00:00:00Z')
  return { sessions, stored, expires, async query(sql, params) {
    assert.doesNotMatch(sql, /public\.notes\b/u)
    if (sql.startsWith('INSERT INTO public.guest_workspaces')) {
      const [id, hash] = params
      assert.equal(hash.length, 32)
      assert.match(sql, /CURRENT_TIMESTAMP \+ INTERVAL '2160 hours'/u)
      const row = { id, expires_at: expires }
      sessions.set(hash.toString('hex'), row)
      return { rows: [row] }
    }
    if (sql.startsWith('SELECT id FROM public.guest_workspaces')) {
      assert.match(sql, /token_hash = \$1 AND expires_at > CURRENT_TIMESTAMP$/u)
      const row = sessions.get(params[0].toString('hex'))
      return { rows: row?.expires_at > new Date() ? [row] : [] }
    }
    if (sql.startsWith('INSERT INTO public.workspace_notes')) {
      assert.match(sql, /\(workspace_id, title, content\) VALUES \(\$1, \$2, \$3\)/u)
      const [workspace, title, content] = params
      const row = { ...note, title, content }
      stored.set(row.id, { workspace, row })
      return { rows: [row] }
    }
    if (sql.includes('ORDER BY updated_at DESC, id DESC')) {
      assert.match(sql, /WHERE workspace_id = \$1 ORDER BY/u)
      return { rows: [...stored.values()].filter(item => item.workspace === params[0]).map(item => item.row) }
    }
    const updating = sql.startsWith('UPDATE')
    assert.match(sql, updating ? /WHERE id = \$3 AND workspace_id = \$4/u : /WHERE id = \$1 AND workspace_id = \$2/u)
    const [id, workspace] = params.slice(-2)
    const item = stored.get(id)
    if (!item || item.workspace !== workspace) return { rows: [] }
    if (updating) item.row = { ...item.row, title: params[0], content: params[1] }
    if (sql.startsWith('DELETE')) stored.delete(id)
    return { rows: [item.row] }
  } }
}

async function openGuest(http, site = origin) {
  const result = await http.post('/api/workspace').set('Origin', site).send({}).expect(200)
  const [cookie] = result.headers['set-cookie']
  const credential = cookie.split(';')[0]
  return { result, cookie, credential, headers: { Origin: site, Cookie: credential, 'X-Zixnote-Workspace-Context': result.body.context } }
}

test('bootstrap returns a noncredential context, stores only the token hash and reuses a valid guest', async () => {
  const db = guestStore()
  const api = request(createApp({ db }))
  const guest = await openGuest(api, 'http://localhost:5173')
  const [, raw] = guest.credential.split('=')
  assert.ok(/^zixnote-guest-local=[A-Za-z0-9_-]{43};/u.test(guest.cookie), 'Expected the local cookie name and token shape')
  for (const attribute of ['Path=/', 'HttpOnly', 'SameSite=Strict']) {
    assert.ok(guest.cookie.split('; ').includes(attribute), `Expected cookie attribute ${attribute}`)
  }
  assert(guest.cookie.includes(`Expires=${db.expires.toUTCString()}`))
  assert.ok(!/; (?:Secure|Domain=)/u.test(guest.cookie), 'Expected a host-only HTTP loopback cookie')
  assert.equal(guest.result.headers['cache-control'], 'no-store')
  assert.deepEqual(Object.keys(guest.result.body), ['context'])
  assert.equal(guest.result.text.includes(raw), false)
  assert.equal(db.sessions.has(createHash('sha256').update(raw).digest('hex')), true)
  const reused = await api.post('/api/workspace').set(guest.headers).send({}).expect(200, guest.result.body)
  assert.ok(!reused.headers['set-cookie'], 'Reusing a valid guest does not issue a cookie')
  assert.equal(db.sessions.size, 1)
  await api.post('/api/workspace').set('Origin', 'http://127.0.0.1:3001').send({ workspaceId }).expect(400)
  await api.post('/api/workspace').set('Origin', origin).type('text').send('{}').expect(415)
  assert.equal(db.sessions.size, 1)
})

test('notes fail closed for missing, malformed, duplicate, unknown and expired guest credentials', async () => {
  const db = guestStore()
  const http = request(createApp({ db }))
  const guest = await openGuest(http)
  for (const headers of [
    { Origin: origin },
    { ...guest.headers, Cookie: 'zixnote-guest-local=invalid' },
    { ...guest.headers, Cookie: `${guest.credential}; ${guest.credential}` },
    fixtureHeaders,
  ]) {
    const api = scoped(http, headers)
    for (const attempt of [api.get('/api/notes'), api.get('/api/notes/1'),
      api.post('/api/notes').send(note), api.put('/api/notes/1').send(note), api.delete('/api/notes/1')]) {
      const result = await attempt.expect(401)
      assert.equal(result.body.error.code, 'WORKSPACE_REQUIRED')
      assert.equal(result.headers['cache-control'], 'no-store')
      assert.ok(!result.headers['set-cookie'], 'A note error does not issue a cookie')
    }
  }
  for (const session of db.sessions.values()) session.expires_at = new Date(0)
  await scoped(http, guest.headers).post('/api/notes').send({ title: 'a', content: 'b' }).expect(401)
  assert.equal(db.stored.size, 0)
  assert.equal(db.sessions.size, 1)
  const replacement = await http.post('/api/workspace').set(guest.headers).send({}).expect(200)
  assert.notEqual(replacement.body.context, guest.result.body.context)
  assert.equal(db.sessions.size, 2)
})

test('rejects untrusted, missing and malformed Origins even when forwarding headers appear trusted', async () => {
  const http = request(createApp({ db: { async query() { assert.fail('Origin rejection must precede storage') } } }))
  for (const candidate of [undefined, 'null', 'https://elsewhere.invalid', `${origin}/`, `${origin}, https://elsewhere.invalid`]) {
    const headers = { Cookie: fixtureHeaders.Cookie, 'X-Forwarded-Host': '127.0.0.1:3000', 'X-Forwarded-Proto': 'http', Host: '127.0.0.1:3000' }
    if (candidate !== undefined) headers.Origin = candidate
    const api = scoped(http, headers)
    for (const attempt of [api.post('/api/workspace').send({}), api.post('/api/notes').send({}),
      api.put('/api/notes/1').send({}), api.delete('/api/notes/1')]) {
      const result = await attempt.expect(403)
      assert.equal(result.body.error.code, 'ORIGIN_NOT_ALLOWED')
      assert.equal(result.headers['access-control-allow-credentials'], undefined)
    }
  }
})

test('isolates two guest workspaces across all note operations and rejects a stale tab context', async () => {
  const db = guestStore()
  const http = request(createApp({ db }))
  const owner = await openGuest(http)
  const stranger = await openGuest(http)
  assert.notEqual(owner.result.body.context, stranger.result.body.context)
  assert.ok(owner.credential !== stranger.credential, 'Expected independent guest credentials')
  const a = scoped(http, owner.headers)
  const b = scoped(http, stranger.headers)
  const input = { title: note.title, content: note.content }
  await a.post('/api/notes').send(input).expect(201, note)
  await a.get('/api/notes').expect(200, [note])
  await b.get('/api/notes').expect(200, [])
  for (const attempt of [b.get('/api/notes/42'), b.put('/api/notes/42').send(input), b.delete('/api/notes/42')]) {
    await attempt.expect(404, { error: { code: 'NOTE_NOT_FOUND', message: 'This note no longer exists.' } })
  }
  await b.get('/api/notes/99').expect(404, { error: { code: 'NOTE_NOT_FOUND', message: 'This note no longer exists.' } })
  const stale = scoped(http, { ...owner.headers, Cookie: stranger.credential })
  const mismatch = await stale.post('/api/notes').send(input).expect(409)
  assert.equal(mismatch.body.error.code, 'WORKSPACE_CHANGED')
  assert.equal(db.stored.size, 1)
  await a.get('/api/notes/42').expect(200, note)
  const updated = { ...note, title: 'Revised' }
  await a.put('/api/notes/42').send({ title: updated.title, content: updated.content }).expect(200, updated)
  await a.delete('/api/notes/42').expect(204)
  await a.get('/api/notes').expect(200, [])
})
