import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createHandler } from '../../netlify/functions/api.js'

const functionPath = '/.netlify/functions/api'
const note = {
  id: 8, title: 'Test', content: '🌱',
  created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
}

function event(httpMethod, path, body) {
  return {
    httpMethod,
    path,
    headers: body ? { 'content-type': 'application/json' } : {},
    body: body ? Buffer.from(JSON.stringify(body)).toString('base64') : null,
    isBase64Encoded: Boolean(body),
  }
}

test('adapter simulation handles original, rewritten and requestPath events', async () => {
  const serve = createHandler({ db: { query: async () => ({ rows: [] }) } })
  for (const input of [
    event('GET', '/api/health'),
    event('GET', `${functionPath}/health`),
    { ...event('GET', '/api/health'), requestPath: `${functionPath}/health` },
    { version: '2.0', rawPath: `${functionPath}/health`, requestContext: { http: { method: 'GET' } }, headers: {} },
  ]) {
    const response = await serve(input, {})
    assert.equal(response.statusCode, 200)
    assert.deepEqual(JSON.parse(response.body), { status: 'ok' })
    assert.equal(response.headers['cache-control'], 'no-store')
    assert.equal(response.headers['x-content-type-options'], 'nosniff')
  }
})

test('adapter simulation preserves JSON writes, Location and an empty 204', async () => {
  const calls = []
  const serve = createHandler({ db: { async query(sql, values) {
    calls.push({ sql, values })
    return { rows: [note] }
  } } })
  const posted = await serve(event('POST', `${functionPath}/notes`, { title: 'Test', content: '🌱' }), {})
  assert.equal(posted.statusCode, 201)
  assert.equal(posted.headers.location, '/api/notes/8')
  assert.deepEqual(JSON.parse(posted.body), note)
  const deleted = await serve(event('DELETE', `${functionPath}/notes/8`), {})
  assert.equal(deleted.statusCode, 204)
  assert.equal(deleted.body, '')
  assert.match(calls[0].sql, /^INSERT/u)
  assert.match(calls[1].sql, /^DELETE/u)
  assert.deepEqual(calls.map(call => call.values), [['Test', '🌱'], [8]])
})

test('adapter simulation preserves missing storage and unknown API errors', async () => {
  const serve = createHandler()
  for (const [path, status, code] of [
    [`${functionPath}/health`, 503, 'SERVICE_UNAVAILABLE'],
    [`${functionPath}/unknown`, 404, 'ROUTE_NOT_FOUND'],
    [functionPath, 404, 'ROUTE_NOT_FOUND'],
  ]) {
    const response = await serve(event('GET', path), {})
    assert.equal(response.statusCode, status)
    assert.equal(JSON.parse(response.body).error.code, code)
    assert.match(response.headers['content-type'], /^application\/json/u)
  }
})
