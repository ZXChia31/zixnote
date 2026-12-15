import express from 'express'
import { apiError } from '../middleware/errors.js'
import { json, requireEmptyBody, requireJson } from '../middleware/json.js'
import { noteBody, noteId } from '../validation.js'

const fields = 'id, title, content, created_at, updated_at'

function found(rows) {
  if (!rows.length) throw apiError(404, 'NOTE_NOT_FOUND', 'This note no longer exists.')
  return rows[0]
}

export function notesRoutes(query, guests) {
  const router = express.Router()

  router.get('/health', async (_req, res) => {
    await query(`SELECT g.id, g.token_hash, g.expires_at, n.workspace_id, n.id, n.title, n.content, n.created_at, n.updated_at
      FROM public.guest_workspaces g CROSS JOIN public.workspace_notes n LIMIT 0`)
    res.json({ status: 'ok' })
  })

  router.use('/notes', guests.checkOrigin, guests.requireWorkspace)

  router.get('/notes', async (req, res) => {
    const { rows } = await query(
      `SELECT ${fields} FROM public.workspace_notes WHERE workspace_id = $1 ORDER BY updated_at DESC, id DESC`,
      [req.workspaceId],
    )
    res.json(rows)
  })

  router.param('id', (req, _res, next, value) => {
    req.noteId = noteId(value)
    next()
  })

  router.get('/notes/:id', async (req, res) => {
    const { rows } = await query(
      `SELECT ${fields} FROM public.workspace_notes WHERE id = $1 AND workspace_id = $2`, [req.noteId, req.workspaceId],
    )
    res.json(found(rows))
  })

  router.post('/notes', requireJson, json, async (req, res) => {
    const { title, content } = noteBody(req.body)
    const { rows: [note] } = await query(
      `INSERT INTO public.workspace_notes (workspace_id, title, content) VALUES ($1, $2, $3) RETURNING ${fields}`,
      [req.workspaceId, title, content],
    )
    res.location(`/api/notes/${note.id}`).status(201).json(note)
  })

  router.put('/notes/:id', requireJson, json, async (req, res) => {
    const { title, content } = noteBody(req.body)
    const { rows } = await query(
      `UPDATE public.workspace_notes SET title = $1, content = $2, updated_at = CURRENT_TIMESTAMP
       WHERE id = $3 AND workspace_id = $4 RETURNING ${fields}`,
      [title, content, req.noteId, req.workspaceId],
    )
    res.json(found(rows))
  })

  router.delete('/notes/:id', requireEmptyBody, async (req, res) => {
    const { rows } = await query(
      'DELETE FROM public.workspace_notes WHERE id = $1 AND workspace_id = $2 RETURNING id', [req.noteId, req.workspaceId],
    )
    found(rows)
    res.status(204).end()
  })

  return router
}
