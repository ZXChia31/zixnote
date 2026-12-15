import serverless from 'serverless-http'
import { createApp } from '../../backend/src/app.js'
import { runtimeDatabase } from '../../backend/src/db.js'
import { guestPolicy } from '../../backend/src/guestSessions.js'

const functionPath = '/.netlify/functions/api'
const productionOrigin = 'https://zixnote.netlify.app'

export function createHandler({ db, origins = productionOrigin } = {}) {
  const serve = serverless(createApp({ db, policy: guestPolicy({ mode: 'https', origins }) }))
  return async (event, context) => {
    const originalPath = event.requestPath ?? (event.version === '2.0' ? event.rawPath : event.path)
    const input = originalPath === functionPath || originalPath?.startsWith(`${functionPath}/`)
      ? { ...event, requestPath: `/api${originalPath.slice(functionPath.length)}` }
      : event
    const response = await serve(input, context)

    // Preserve one cookie as one item, including the comma in its Expires attribute.
    const singleCookie = response.headers['set-cookie']
    if (singleCookie) {
      delete response.headers['set-cookie']
      if (event.version === '2.0') response.cookies.push(singleCookie)
      else response.multiValueHeaders['set-cookie'] = [singleCookie]
    }
    return response
  }
}

let serve
export function handler(event, context) {
  serve ??= createHandler({ db: runtimeDatabase(process.env.DATABASE_URL), origins: process.env.ZIXNOTE_GUEST_ORIGINS })
  return serve(event, context)
}
