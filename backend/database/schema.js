import { readFile } from 'node:fs/promises'

function columnMatches(column, type) {
  return column?.data_type === type && column.is_nullable === 'NO'
}

async function describeTable(db, table) {
  const { rows: columns } = await db.query(
    `SELECT column_name, data_type, is_nullable, is_identity, identity_generation,
            character_maximum_length, datetime_precision, column_default
     FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1`, [table],
  )
  return new Map(columns.map(column => [column.column_name, column]))
}

async function describeConstraints(db, table) {
  const { rows } = await db.query(
    `SELECT contype AS type, convalidated AS valid, pg_get_constraintdef(oid) AS definition,
            pg_get_expr(conbin, conrelid) AS expression
     FROM pg_constraint WHERE conrelid = $1::regclass AND contype IN ('c', 'p', 'u')`, [`public.${table}`],
  )
  return rows.filter(row => row.valid)
}

function checkExpressions(constraints) {
  return new Set(constraints.filter(row => row.type === 'c').map(row =>
    row.expression.replace(/::text|[()\s]/gu, '').toLowerCase(),
  ))
}

export async function verifySchema(db, table = 'notes') {
  const byName = await describeTable(db, table)
  const types = {
    id: 'integer',
    title: 'character varying',
    content: 'text',
    created_at: 'timestamp with time zone',
    updated_at: 'timestamp with time zone',
  }
  if (table === 'workspace_notes') types.workspace_id = 'uuid'
  for (const [name, type] of Object.entries(types)) {
    if (!columnMatches(byName.get(name), type)) {
      throw new Error(`The ${table} columns do not match the Zixnote schema.`)
    }
  }
  const id = byName.get('id')
  if (byName.size !== Object.keys(types).length || id.is_identity !== 'YES' || id.identity_generation !== 'ALWAYS'
      || Number(byName.get('title').character_maximum_length) !== 120
      || ['created_at', 'updated_at'].some(name => {
        const column = byName.get(name)
        return Number(column.datetime_precision) !== 3 || column.column_default !== 'now()'
      })) {
    throw new Error(`The ${table} generation, length or timestamp settings are incompatible.`)
  }

  const constraints = await describeConstraints(db, table)
  const checks = checkExpressions(constraints)
  if (!constraints.some(row => row.type === 'p' && row.definition === 'PRIMARY KEY (id)')
      || ![
        'char_lengthbtrimtitle>=1andchar_lengthbtrimtitle<=120',
        'char_lengthbtrimcontent>=1',
        'char_lengthcontent<=10000',
      ].every(check => checks.has(check))) {
    throw new Error(`The ${table} primary key or required check constraints are incompatible.`)
  }
}

export async function verifyGuestSchema(db) {
  await verifySchema(db, 'workspace_notes')
  const columns = await describeTable(db, 'guest_workspaces')
  const created = columns.get('created_at')
  const expires = columns.get('expires_at')
  if (columns.size !== 4 || !columnMatches(columns.get('id'), 'uuid') || !columnMatches(columns.get('token_hash'), 'bytea')
      || ![created, expires].every(column => columnMatches(column, 'timestamp with time zone') && Number(column.datetime_precision) === 0)
      || created.column_default !== 'now()') {
    throw new Error('The guest workspace columns do not match the Zixnote schema.')
  }
  const constraints = await describeConstraints(db, 'guest_workspaces')
  const checks = checkExpressions(constraints)
  if (!constraints.some(row => row.type === 'p' && row.definition === 'PRIMARY KEY (id)')
      || !constraints.some(row => row.type === 'u' && row.definition === 'UNIQUE (token_hash)')
      || !checks.has('octet_lengthtoken_hash=32') || !checks.has('expires_at>created_at')) {
    throw new Error('The guest workspace constraints are incompatible.')
  }
  const { rows: [ownership] } = await db.query(`
    SELECT EXISTS (
      SELECT 1 FROM pg_constraint
      WHERE conrelid = 'public.workspace_notes'::regclass AND confrelid = 'public.guest_workspaces'::regclass
        AND contype = 'f' AND convalidated AND NOT condeferrable AND confdeltype = 'r'
        AND conkey = ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid = conrelid AND attname = 'workspace_id')]
        AND confkey = ARRAY[(SELECT attnum FROM pg_attribute WHERE attrelid = confrelid AND attname = 'id')]
    ) AS foreign_key,
    EXISTS (
      SELECT 1 FROM pg_index
      WHERE indrelid = 'public.workspace_notes'::regclass AND indisvalid AND indisready
        AND pg_get_indexdef(indexrelid) LIKE '% USING btree (workspace_id, updated_at DESC, id DESC)'
    ) AS retrieval_index`)
  if (!ownership?.foreign_key || !ownership.retrieval_index) {
    throw new Error('Workspace note ownership or its retrieval index is incompatible.')
  }
}

export async function initialiseSchema(pool) {
  const [legacy, guest] = await Promise.all(['schema.sql', 'guest-schema.sql'].map(file =>
    readFile(new URL(file, import.meta.url), 'utf8'),
  ))
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query(legacy)
    await verifySchema(client)
    await client.query(guest)
    await verifyGuestSchema(client)
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    throw error
  } finally {
    client.release()
  }
}
