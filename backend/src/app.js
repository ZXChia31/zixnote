import express from 'express'
import { apiError, handleApiError } from './middleware/errors.js'
import { notesRoutes } from './routes/notes.js'

export function createApp({ db } = {}) {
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

  api.use(notesRoutes(db))
  api.use((_req, _res, next) => next(apiError(404, 'ROUTE_NOT_FOUND', 'API route not found.')))
  api.use(handleApiError)

  app.use('/api', api)
  return app
}
