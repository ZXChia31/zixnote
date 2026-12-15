import { fileURLToPath } from 'node:url'

export function loadLocalEnv() {
  try {
    process.loadEnvFile(fileURLToPath(new URL('../../.env', import.meta.url)))
  } catch (error) {
    if (error.code !== 'ENOENT') throw new Error('The repository environment file could not be loaded.')
  }
}

const connectionOptions = new Set([
  'sslmode', 'sslnegotiation', 'channel_binding', 'application_name', 'options',
  'sslrootcert', 'sslcert', 'sslkey',
])

export function databaseTarget(connectionString) {
  try {
    const url = new URL(connectionString)
    const host = url.hostname.replace(/^\[|\]$/gu, '').replace(/\.$/u, '').toLowerCase()
    const database = decodeURI(url.pathname.slice(1))
    const port = Number(url.port || 5432)
    const keys = [...url.searchParams.keys()]
    if (!['postgres:', 'postgresql:'].includes(url.protocol) || !host
        || !/^[a-z0-9.:-]+$/u.test(host) || !database || database.includes('/')
        || !url.username || !url.password || url.hash || !Number.isInteger(port) || port < 1 || port > 65535
        || new Set(keys).size !== keys.length || keys.some(key => !connectionOptions.has(key))
        || [database, decodeURIComponent(url.username), decodeURIComponent(url.password)].some(value => value.includes('\0'))) {
      throw new Error()
    }
    const neon = host.endsWith('.neon.tech')
    return {
      url,
      host,
      port,
      database,
      endpoint: neon ? host.replace(/-pooler(?=\.)/u, '') : host,
      pooled: neon && host.includes('-pooler.'),
    }
  } catch {
    throw new Error('Provide an explicit PostgreSQL URL with a host, database, user and password.')
  }
}

export function directDatabaseUrl(pooledUrl, directUrl) {
  if (!directUrl) throw new Error('DATABASE_URL_DIRECT is required.')
  const direct = databaseTarget(directUrl)
  if (direct.pooled) throw new Error('DATABASE_URL_DIRECT must use the direct endpoint.')
  if (pooledUrl) {
    const runtime = databaseTarget(pooledUrl)
    if (runtime.endpoint !== direct.endpoint || runtime.port !== direct.port || runtime.database !== direct.database) {
      throw new Error('The runtime and direct database targets do not match.')
    }
  }
  return directUrl
}

export function testDatabaseUrl(env) {
  const { TEST_DATABASE_URL: url, TEST_DATABASE_HOST: host, TEST_DATABASE_NAME: database } = env
  if (!url || !host || !database) {
    throw new Error('Set TEST_DATABASE_URL, TEST_DATABASE_HOST and TEST_DATABASE_NAME for a separate test endpoint.')
  }
  const target = databaseTarget(url)
  if (target.host !== host.toLowerCase() || target.database !== database) {
    throw new Error('The test database target does not match the separately configured identity.')
  }
  for (const knownUrl of [env.DATABASE_URL, env.DATABASE_URL_DIRECT, env.PRODUCTION_DATABASE_URL]) {
    if (knownUrl && databaseTarget(knownUrl).endpoint === target.endpoint) {
      throw new Error('The test database must use an endpoint separate from development and production.')
    }
  }
  return url
}
