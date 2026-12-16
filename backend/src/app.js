import express from 'express'
import { guestPolicy, guestSessions } from './guestSessions.js'
import { apiError, handleApiError, isDatabaseUnavailable, storageUnavailable } from './middleware/errors.js'
import { json, requireJson } from './middleware/json.js'
import { notesRoutes } from './routes/notes.js'

export function createApp({ db, policy = guestPolicy() } = {}) {
  const app = express()
  const api = express.Router()

  app.disable('x-powered-by')
  app.use((_req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff')
    next()
  })

  api.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })

  async function query(sql, parameters) {
    if (!db) throw storageUnavailable()
    try {
      return await db.query(sql, parameters)
    } catch (error) {
      if (isDatabaseUnavailable(error)) throw storageUnavailable()
      throw error
    }
  }

  const guests = guestSessions(query, policy)
  api.post('/workspace', guests.checkOrigin, requireJson, json, guests.bootstrap)
  api.use(notesRoutes(query, guests))
  api.use((_req, _res, next) => next(apiError(404, 'ROUTE_NOT_FOUND', 'API route not found.')))
  api.use(handleApiError)

  app.use('/api', api)
  return app
}
