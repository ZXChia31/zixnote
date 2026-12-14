import express from 'express'

export function createApp({ db } = {}) {
  const app = express()
  const api = express.Router()

  app.disable('x-powered-by')

  api.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })

  // Database access will use the injected db dependency when storage is implemented.
  api.get('/health', (_req, res) => {
    res.status(503).json({
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: 'Database connectivity has not yet been configured.',
      },
    })
  })

  api.use((_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'API route not found.',
      },
    })
  })

  app.use('/api', api)
  return app
}
