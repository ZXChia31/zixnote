import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import request from 'supertest'
import { initialiseSchema, verifyGuestSchema, verifySchema } from '../database/schema.js'
import { createApp } from '../src/app.js'
import { loadLocalEnv, testDatabaseUrl } from '../src/config.js'
import { createPool } from '../src/db.js'

const origin = 'http://127.0.0.1:3000'

async function openGuest(http) {
  const response = await http.post('/api/workspace').set('Origin', origin).send({}).expect(200)
  return {
    Origin: origin,
    Cookie: response.headers['set-cookie'][0].split(';')[0],
    'X-Zixnote-Workspace-Context': response.body.context,
  }
}

test('real isolated PostgreSQL migration, two guest workspaces and persisted CRUD', { timeout: 90_000 }, async () => {
  loadLocalEnv()
  const connection = testDatabaseUrl(process.env)
  let pool = createPool(connection)
  const marker = `zixnote-test-${randomUUID()}`
  const updatedTitle = `${marker} updated`
  const content = '  你好 🌱 é\nSELECT id FROM public.notes; O’Reilly  '
  const newWorkspaces = []
  let verifiedTarget = false
  let legacyAttempted = false
  const db = { async query(sql, parameters) {
    if (sql.startsWith('INSERT INTO public.guest_workspaces')) newWorkspaces.push(parameters)
    return pool.query(sql, parameters)
  } }

  try {
    const { rows: [identity] } = await pool.query('SELECT current_database() AS name').catch(() => {
      throw new Error('Could not verify the isolated PostgreSQL connection.')
    })
    assert.equal(identity.name === process.env.TEST_DATABASE_NAME, true, 'Unexpected live test database identity')
    // An empty test database can be prepared with the legacy schema first to exercise this transition.
    await verifySchema(pool)
    verifiedTarget = true
    legacyAttempted = true
    const { rows: [legacy] } = await pool.query(
      'INSERT INTO public.notes (title, content) VALUES ($1, $2) RETURNING id, title, content', [marker, marker],
    )
    await initialiseSchema(pool)
    await verifyGuestSchema(pool)

    let http = request(createApp({ db }))
    await http.get('/api/health').expect(200, { status: 'ok' })
    const owner = await openGuest(http)
    const stranger = await openGuest(http)
    assert.notEqual(owner['X-Zixnote-Workspace-Context'], stranger['X-Zixnote-Workspace-Context'])
    await http.get('/api/notes').set(owner).expect(200, [])
    await http.get('/api/notes').set(stranger).expect(200, [])
    await http.get(`/api/notes/${legacy.id}`).set(owner).expect(404)
    const { body: first } = await http.post('/api/notes').set(owner).send({ title: marker, content }).expect(201)
    const { body: second } = await http.post('/api/notes').set(owner).send({ title: marker, content: 'Same title' }).expect(201)
    assert(Number.isInteger(first.id) && first.id > 0 && first.id !== second.id)
    assert.equal(new Date(first.created_at).toISOString(), first.created_at)
    assert.equal(first.updated_at, first.created_at)
    assert.equal(first.content, content)
    const [ownerId, ownerHash] = newWorkspaces[0]
    const { rows: [stored] } = await pool.query(
      'SELECT title, content, created_at FROM public.workspace_notes WHERE id = $1 AND workspace_id = $2', [first.id, ownerId],
    )
    assert.deepEqual(stored, { title: marker, content, created_at: new Date(first.created_at) })
    await http.get('/api/notes').set(owner).expect(200, [second, first])
    await http.get('/api/notes').set(stranger).expect(200, [])
    for (const [verb, payload] of [['get'], ['put', { title: 'Foreign update', content }], ['delete']]) {
      const operation = http[verb](`/api/notes/${first.id}`).set(stranger)
      if (payload) operation.send(payload)
      const forbidden = await operation.expect(404)
      assert.equal(forbidden.body.error.code, 'NOTE_NOT_FOUND')
    }
    await http.get(`/api/notes/${first.id}`).set(owner).expect(200, first)
    await delay(10)
    const { body: updated } = await http.put(`/api/notes/${first.id}`).set(owner)
      .send({ title: updatedTitle, content }).expect(200)
    assert.equal(updated.title, updatedTitle)
    assert.equal(updated.created_at, first.created_at)
    assert(updated.updated_at > first.updated_at)
    await http.get(`/api/notes/${second.id}`).set(owner).expect(200, second)
    const { rows: [storedUpdate] } = await pool.query(
      'SELECT title, content, created_at, updated_at FROM public.workspace_notes WHERE id = $1 AND workspace_id = $2', [first.id, ownerId],
    )
    assert.deepEqual(storedUpdate, {
      title: updatedTitle, content, created_at: new Date(first.created_at), updated_at: new Date(updated.updated_at),
    })
    await assert.rejects(
      pool.query('INSERT INTO public.workspace_notes (workspace_id, title, content) VALUES ($1, $2, $3)', [ownerId, marker, '  ']),
      { code: '23514' },
    )
    await assert.rejects(
      pool.query('DELETE FROM public.guest_workspaces WHERE id = $1 AND token_hash = $2', [ownerId, ownerHash]),
      { code: '23001', constraint: 'workspace_notes_workspace_id_fkey' },
    )
    await http.get(`/api/notes/${first.id}`).set(owner).expect(200, updated)
    await http.get(`/api/notes/${second.id}`).set(owner).expect(200, second)
    await initialiseSchema(pool)
    const { rows: legacyAfter } = await pool.query('SELECT id, title, content FROM public.notes WHERE id = $1', [legacy.id])
    assert.deepEqual(legacyAfter, [legacy])
    await pool.end()
    pool = createPool(connection)
    http = request(createApp({ db }))
    const reopened = await http.post('/api/workspace').set(owner).send({}).expect(200)
    assert.equal(reopened.body.context, owner['X-Zixnote-Workspace-Context'])
    assert.ok(!reopened.headers['set-cookie'], 'Restart preserved the existing guest without issuing a cookie')
    await http.get(`/api/notes/${first.id}`).set(owner).expect(200, updated)
    await http.get('/api/notes').set(stranger).expect(200, [])
    await http.delete(`/api/notes/${first.id}`).set(owner).expect(204)
    const { rows } = await pool.query('SELECT id FROM public.workspace_notes WHERE id = $1 AND workspace_id = $2', [first.id, ownerId])
    assert.deepEqual(rows, [])
    for (const method of ['get', 'delete']) {
      const missing = await http[method](`/api/notes/${first.id}`).set(owner).expect(404)
      assert.equal(missing.body.error.code, 'NOTE_NOT_FOUND')
    }
  } finally {
    try {
      if (verifiedTarget) {
        for (const [id, hash] of newWorkspaces) {
          await pool.query(`DELETE FROM public.workspace_notes WHERE workspace_id IN (
            SELECT id FROM public.guest_workspaces WHERE id = $1 AND token_hash = $2
          )`, [id, hash])
          await pool.query('DELETE FROM public.guest_workspaces WHERE id = $1 AND token_hash = $2', [id, hash])
        }
        if (legacyAttempted) await pool.query('DELETE FROM public.notes WHERE title = $1 AND content = $1', [marker])
      }
    } finally {
      await pool.end()
    }
  }
})
