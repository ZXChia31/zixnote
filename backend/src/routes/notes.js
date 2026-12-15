import express from 'express'
import { apiError, isDatabaseUnavailable, storageUnavailable } from '../middleware/errors.js'
import { noteBody, noteId } from '../validation.js'

const fields = 'id, title, content, created_at, updated_at'
const utf8 = new TextDecoder('utf-8', { fatal: true })

const json = express.json({
  limit: 128 * 1024,
  strict: false,
  inflate: false,
  verify(_req, _res, bytes) {
    utf8.decode(bytes)
  },
})

function requireJson(req, _res, next) {
  const [mediaType, ...options] = (req.get('Content-Type') ?? '').toLowerCase().split(';')
  const charset = options.find(option => /^\s*charset\s*=/u.test(option))
  if (mediaType.trim() !== 'application/json' || (charset && !/^\s*charset\s*=\s*(utf-8|"utf-8")\s*$/u.test(charset))) {
    throw apiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Send uncompressed UTF-8 application/json.')
  }
  next()
}

function found(rows) {
  if (!rows.length) throw apiError(404, 'NOTE_NOT_FOUND', 'This note no longer exists.')
  return rows[0]
}

export function notesRoutes(db) {
  const router = express.Router()

  async function query(sql, parameters) {
    if (!db) throw storageUnavailable()
    try {
      return await db.query(sql, parameters)
    } catch (error) {
      if (isDatabaseUnavailable(error)) throw storageUnavailable()
      throw error
    }
  }

  router.get('/health', async (_req, res) => {
    await query('SELECT id FROM public.notes LIMIT 1')
    res.json({ status: 'ok' })
  })

  router.get('/notes', async (_req, res) => {
    const { rows } = await query(`SELECT ${fields} FROM public.notes ORDER BY updated_at DESC, id DESC`)
    res.json(rows)
  })

  router.param('id', (req, _res, next, value) => {
    req.noteId = noteId(value)
    next()
  })

  router.get('/notes/:id', async (req, res) => {
    const { rows } = await query(`SELECT ${fields} FROM public.notes WHERE id = $1`, [req.noteId])
    res.json(found(rows))
  })

  router.post('/notes', requireJson, json, async (req, res) => {
    const { title, content } = noteBody(req.body)
    const { rows: [note] } = await query(
      `INSERT INTO public.notes (title, content) VALUES ($1, $2) RETURNING ${fields}`,
      [title, content],
    )
    res.location(`/api/notes/${note.id}`).status(201).json(note)
  })

  router.put('/notes/:id', requireJson, json, async (req, res) => {
    const { title, content } = noteBody(req.body)
    const { rows } = await query(
      `UPDATE public.notes SET title = $1, content = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $3 RETURNING ${fields}`,
      [title, content, req.noteId],
    )
    res.json(found(rows))
  })

  router.delete('/notes/:id', async (req, res) => {
    const { rows } = await query('DELETE FROM public.notes WHERE id = $1 RETURNING id', [req.noteId])
    found(rows)
    res.status(204).end()
  })

  return router
}
