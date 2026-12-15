import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import request from 'supertest'
import { initialiseSchema, verifySchema } from '../database/schema.js'
import { createApp } from '../src/app.js'
import { loadLocalEnv, testDatabaseUrl } from '../src/config.js'
import { createPool } from '../src/db.js'

test('real isolated PostgreSQL schema, persistence and CRUD lifecycle', { timeout: 90_000 }, async () => {
  loadLocalEnv()
  const pool = createPool(testDatabaseUrl(process.env))
  const marker = `zixnote-test-${randomUUID()}`
  const updatedTitle = `${marker} updated`
  const content = '  你好 🌱 é\nSELECT id FROM public.notes; O’Reilly  '
  let verifiedTarget = false
  try {
    const { rows: [identity] } = await pool.query('SELECT current_database() AS name').catch(() => {
      throw new Error('Could not verify the isolated PostgreSQL connection.')
    })
    assert.equal(identity.name === process.env.TEST_DATABASE_NAME, true, 'Unexpected live test database identity')
    await verifySchema(pool)
    verifiedTarget = true
    const api = request(createApp({ db: pool }))
    await api.get('/api/health').expect(200, { status: 'ok' })
    const { body: first } = await api.post('/api/notes').send({ title: marker, content }).expect(201)
    const { body: second } = await api.post('/api/notes').send({ title: marker, content: 'Same title' }).expect(201)
    assert(Number.isInteger(first.id) && first.id > 0 && first.id !== second.id)
    assert.equal(new Date(first.created_at).toISOString(), first.created_at)
    assert.equal(first.updated_at, first.created_at)
    assert.equal(first.content, content)
    const { rows: [stored] } = await pool.query('SELECT title, content, created_at FROM public.notes WHERE id = $1', [first.id])
    assert.deepEqual(stored, { title: marker, content, created_at: new Date(first.created_at) })
    await api.get(`/api/notes/${first.id}`).expect(200, first)
    const { body: list } = await api.get('/api/notes').expect(200)
    const pair = list.filter(note => [first.id, second.id].includes(note.id))
    assert.deepEqual(pair, [second, first])
    await delay(10)
    const { body: updated } = await api.put(`/api/notes/${first.id}`)
      .send({ title: updatedTitle, content }).expect(200)
    assert.equal(updated.title, updatedTitle)
    assert.equal(updated.created_at, first.created_at)
    assert(updated.updated_at > first.updated_at)
    await api.get(`/api/notes/${second.id}`).expect(200, second)
    const { rows: [storedUpdate] } = await pool.query(
      'SELECT title, content, created_at, updated_at FROM public.notes WHERE id = $1', [first.id],
    )
    assert.deepEqual(storedUpdate, {
      title: updatedTitle, content, created_at: new Date(first.created_at), updated_at: new Date(updated.updated_at),
    })
    await assert.rejects(
      pool.query('INSERT INTO public.notes (title, content) VALUES ($1, $2)', [marker, ' '.repeat(2)]),
      { code: '23514' },
    )
    await initialiseSchema(pool)
    await api.get(`/api/notes/${first.id}`).expect(200, updated)
    await api.delete(`/api/notes/${first.id}`).expect(204)
    const { rows } = await pool.query('SELECT id FROM public.notes WHERE id = $1', [first.id])
    assert.deepEqual(rows, [])
    for (const method of ['get', 'delete']) {
      const missing = await api[method](`/api/notes/${first.id}`).expect(404)
      assert.equal(missing.body.error.code, 'NOTE_NOT_FOUND')
    }
  } finally {
    try {
      if (verifiedTarget) {
        await pool.query('DELETE FROM public.notes WHERE title = ANY($1::text[])', [[marker, updatedTitle]])
      }
    } finally {
      await pool.end()
    }
  }
})
