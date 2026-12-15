import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { createHandler } from '../../netlify/functions/api.js'

const functionPath = '/.netlify/functions/api'
const origin = 'https://zixnote.netlify.app'
const workspaceId = '11111111-1111-4111-8111-111111111111'
const hash = createHash('sha256').update(Buffer.alloc(32, 11).toString('base64url')).digest()
const cookie = `__Host-zixnote-guest=${Buffer.alloc(32, 11).toString('base64url')}`
const context = createHash('sha256').update(`zixnote:workspace:${workspaceId}`).digest('base64url')
const note = {
  id: 8, title: 'Test', content: '🌱',
  created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
}

function event(httpMethod, path, body, headers = {}) {
  return {
    httpMethod,
    path,
    headers: { ...(body && { 'content-type': 'application/json' }), ...headers },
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
    if (sql.startsWith('SELECT id FROM public.guest_workspaces')) {
      assert.deepEqual(values, [hash])
      return { rows: [{ id: workspaceId }] }
    }
    calls.push({ sql, values })
    return { rows: [note] }
  } } })
  const headers = { Origin: origin, Cookie: cookie, 'X-Zixnote-Workspace-Context': context }
  const posted = await serve(event('POST', `${functionPath}/notes`, { title: 'Test', content: '🌱' }, headers), {})
  assert.equal(posted.statusCode, 201)
  assert.equal(posted.headers.location, '/api/notes/8')
  assert.deepEqual(JSON.parse(posted.body), note)
  const deleted = await serve(event('DELETE', `${functionPath}/notes/8`, undefined, headers), {})
  assert.equal(deleted.statusCode, 204)
  assert.equal(deleted.body, '')
  assert.match(calls[0].sql, /^INSERT/u)
  assert.match(calls[1].sql, /^DELETE/u)
  assert.deepEqual(calls.map(call => call.values), [[workspaceId, 'Test', '🌱'], [8, workspaceId]])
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

test('adapter preserves secure host cookie issuance and reuse in both event formats', async () => {
  const preview = 'https://preview.example.net'
  const recorded = new Map()
  const expires = new Date('2099-04-01T00:00:00Z')
  const serve = createHandler({ origins: preview, db: { async query(sql, [idOrHash, tokenHash]) {
    if (!sql.startsWith('INSERT')) return { rows: [recorded.get(idOrHash.toString('hex'))].filter(Boolean) }
    const row = { id: idOrHash, expires_at: expires }
    recorded.set(tokenHash.toString('hex'), row)
    return { rows: [row] }
  } } })
  const rejected = await serve(event('POST', '/api/workspace', {}, { origin, 'x-forwarded-host': 'preview.example.net' }), {})
  assert.equal(rejected.statusCode, 403)
  for (const version of [1, 2]) {
    const request = version === 1
      ? event('POST', `${functionPath}/workspace`, {}, { origin: preview, 'x-forwarded-proto': 'http' })
      : { version: '2.0', rawPath: `${functionPath}/workspace`, rawQueryString: '', body: '{}',
          requestContext: { http: { method: 'POST' } }, headers: { 'Content-Type': 'application/json', origin: preview } }
    const response = await serve(request, {})
    assert.equal(response.statusCode, 200)
    assert.equal(response.headers['cache-control'], 'no-store')
    const [setCookie] = version === 1 ? response.multiValueHeaders['set-cookie'] : response.cookies
    assert.ok(/^__Host-zixnote-guest=[A-Za-z0-9_-]{43};/u.test(setCookie), 'Expected the HTTPS cookie name and token shape')
    for (const attribute of ['Path=/', 'HttpOnly', 'SameSite=Strict', 'Secure', `Expires=${expires.toUTCString()}`]) {
      assert.ok(setCookie.split('; ').includes(attribute), attribute)
    }
    assert.ok(!/; Domain=/u.test(setCookie), 'Expected a host-only cookie')
    const credential = setCookie.split(';')[0]
    assert.equal(response.body.includes(credential.split('=')[1]), false)
    const subsequent = version === 1 ? { ...request, headers: { ...request.headers, Cookie: credential } }
      : { ...request, cookies: [credential] }
    const reused = await serve(subsequent, {})
    assert.equal(reused.statusCode, 200)
    assert.deepEqual(JSON.parse(reused.body), JSON.parse(response.body))
    assert.ok(!(reused.multiValueHeaders?.['set-cookie'] ?? reused.cookies?.[0]), 'Reuse does not set another cookie')
  }
  assert.equal(recorded.size, 2)
})
