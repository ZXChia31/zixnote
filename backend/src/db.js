import pg from 'pg'
import { databaseTarget } from './config.js'

export function createPool(connectionString) {
  const { url } = databaseTarget(connectionString)
  const mode = url.searchParams.get('sslmode')
  const binding = url.searchParams.get('channel_binding')
  const negotiation = url.searchParams.get('sslnegotiation')
  if ((mode !== null && !['require', 'verify-full'].includes(mode)) || process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0') {
    throw new Error('Database connections require verified TLS. Use sslmode=verify-full.')
  }
  if (binding !== null && !['prefer', 'disable'].includes(binding)) {
    throw new Error('This pg driver supports optional channel binding. Use channel_binding=prefer if permitted.')
  }
  if (negotiation !== null && !['postgres', 'direct'].includes(negotiation)) {
    throw new Error('Unsupported PostgreSQL TLS negotiation mode.')
  }
  url.searchParams.set('sslmode', 'verify-full')
  url.searchParams.set('sslnegotiation', negotiation ?? 'postgres')
  url.port ||= '5432'

  const pool = new pg.Pool({
    connectionString: url.href,
    enableChannelBinding: binding !== 'disable',
    max: 2,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 8_000,
    query_timeout: 5_000,
  })
  pool.on('error', () => console.error('An idle Zixnote database connection was lost.'))
  return pool
}

export function runtimeDatabase(connectionString) {
  if (!connectionString) return undefined
  try {
    return createPool(connectionString)
  } catch {
    console.error('Zixnote database runtime configuration is invalid. Check the documented URL options.')
    return undefined
  }
}
