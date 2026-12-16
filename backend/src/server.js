import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { createApp } from './app.js'
import { loadLocalEnv } from './config.js'
import { runtimeDatabase } from './db.js'
import { guestPolicy } from './guestSessions.js'

loadLocalEnv()
const port = Number(process.env.PORT ?? 3000)
const host = process.env.HOST || '127.0.0.1'
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer from 1 to 65535.')
}

const policy = guestPolicy({ mode: process.env.ZIXNOTE_GUEST_MODE, origins: process.env.ZIXNOTE_GUEST_ORIGINS })
const db = runtimeDatabase(process.env.DATABASE_URL)
const app = createApp({ db, policy })
const frontendDist = fileURLToPath(new URL('../../frontend/dist/', import.meta.url))
app.use(express.static(frontendDist))
app.get('/', (_req, res) => {
  res.status(503).type('text').send('Frontend assets are unavailable. Run npm run build or start Vite with npm run dev.')
})
if (!existsSync(new URL('../../frontend/dist/index.html', import.meta.url))) {
  console.log('Frontend assets are unavailable on Express. Build the frontend or use the Vite development server.')
}

const server = app.listen(port, host, async (error) => {
  if (error) {
    console.error(`Zixnote could not listen on port ${port} (${error.code ?? 'listen failed'}).`)
    process.exitCode = 1
    await db?.end()
    return
  }

  console.log(`Zixnote listening on port ${port}.`)
})

function shutdown() {
  const forceClose = setTimeout(() => server.closeAllConnections(), 5_000)
  forceClose.unref()
  const deadline = setTimeout(() => process.exit(1), 12_000)
  deadline.unref()
  server.close(async (error) => {
    if (error) process.exitCode = 1
    try {
      await db?.end()
    } catch {
      process.exitCode = 1
    } finally {
      clearTimeout(forceClose)
      clearTimeout(deadline)
    }
  })
}

process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
