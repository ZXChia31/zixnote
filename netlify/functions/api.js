import serverless from 'serverless-http'
import { createApp } from '../../backend/src/app.js'
import { runtimeDatabase } from '../../backend/src/db.js'

const functionPath = '/.netlify/functions/api'

export function createHandler({ db } = {}) {
  const serve = serverless(createApp({ db }))
  return (event, context) => {
    const originalPath = event.requestPath ?? (event.version === '2.0' ? event.rawPath : event.path)
    if (originalPath === functionPath || originalPath?.startsWith(`${functionPath}/`)) {
      return serve({ ...event, requestPath: `/api${originalPath.slice(functionPath.length)}` }, context)
    }
    return serve({ ...event }, context)
  }
}

let serve
export function handler(event, context) {
  serve ??= createHandler({ db: runtimeDatabase(process.env.DATABASE_URL) })
  return serve(event, context)
}
