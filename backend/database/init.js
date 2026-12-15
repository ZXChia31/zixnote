import { directDatabaseUrl, loadLocalEnv } from '../src/config.js'
import { createPool } from '../src/db.js'
import { initialiseSchema } from './schema.js'

let pool
try {
  loadLocalEnv()
  pool = createPool(directDatabaseUrl(process.env.DATABASE_URL, process.env.DATABASE_URL_DIRECT))
} catch (error) {
  console.error(`Database configuration error. ${error.message}`)
  process.exitCode = 1
}

if (pool) {
  try {
    await initialiseSchema(pool)
    console.log('The legacy and guest workspace schemas were initialised and verified.')
  } catch {
    console.error('Schema initialisation or verification failed. Check database access, privileges and schema compatibility.')
    process.exitCode = 1
  } finally {
    await pool.end()
  }
}
