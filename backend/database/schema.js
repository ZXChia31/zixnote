import { readFile } from 'node:fs/promises'

export async function verifySchema(db) {
  const { rows: columns } = await db.query(
    `SELECT column_name, data_type, is_nullable, is_identity, identity_generation,
            character_maximum_length, datetime_precision, column_default
     FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'notes'`,
  )
  const byName = new Map(columns.map(column => [column.column_name, column]))
  const types = {
    id: 'integer',
    title: 'character varying',
    content: 'text',
    created_at: 'timestamp with time zone',
    updated_at: 'timestamp with time zone',
  }
  for (const [name, type] of Object.entries(types)) {
    const column = byName.get(name)
    if (!column || column.data_type !== type || column.is_nullable !== 'NO') {
      throw new Error('The notes table columns do not match the Zixnote schema.')
    }
  }
  const id = byName.get('id')
  if (columns.length !== 5 || id.is_identity !== 'YES' || id.identity_generation !== 'ALWAYS'
      || Number(byName.get('title').character_maximum_length) !== 120
      || ['created_at', 'updated_at'].some(name => {
        const column = byName.get(name)
        return Number(column.datetime_precision) !== 3 || column.column_default !== 'now()'
      })) {
    throw new Error('The notes table generation, length or timestamp settings are incompatible.')
  }

  const { rows: constraints } = await db.query(
    `SELECT contype AS type, convalidated AS valid, pg_get_constraintdef(oid) AS definition,
            pg_get_expr(conbin, conrelid) AS expression
     FROM pg_constraint WHERE conrelid = 'public.notes'::regclass AND contype IN ('c', 'p')`,
  )
  const checks = new Set(constraints.filter(row => row.type === 'c' && row.valid).map(row =>
    row.expression.replace(/::text|[()\s]/gu, '').toLowerCase(),
  ))
  if (!constraints.some(row => row.type === 'p' && row.valid && row.definition === 'PRIMARY KEY (id)')
      || ![
        'char_lengthbtrimtitle>=1andchar_lengthbtrimtitle<=120',
        'char_lengthbtrimcontent>=1',
        'char_lengthcontent<=10000',
      ].every(check => checks.has(check))) {
    throw new Error('The notes table primary key or required check constraints are incompatible.')
  }
}

export async function initialiseSchema(pool) {
  const sql = await readFile(new URL('./schema.sql', import.meta.url), 'utf8')
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    await client.query(sql)
    await verifySchema(client)
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    throw error
  } finally {
    client.release()
  }
}
