import { fileURLToPath } from 'node:url'
import express from 'express'
import { createApp } from './app.js'

const port = Number(process.env.PORT ?? 3000)
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer from 1 to 65535.')
}

const app = createApp({})
const frontendDist = fileURLToPath(new URL('../../frontend/dist/', import.meta.url))
app.use(express.static(frontendDist))

app.listen(port, (error) => {
  if (error) {
    console.error(`Zixnote could not listen on port ${port} (${error.code ?? error.message}).`)
    process.exitCode = 1
    return
  }

  console.log(`Zixnote listening on http://localhost:${port}`)
})
