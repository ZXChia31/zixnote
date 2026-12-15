import assert from 'node:assert/strict'
import { test } from 'node:test'
import { verifyGuestSchema, verifySchema } from '../database/schema.js'
import { countCodePoints, validateNote } from '../../shared/noteRules.js'
import { databaseTarget, directDatabaseUrl, testDatabaseUrl } from '../src/config.js'
import { createPool } from '../src/db.js'
import { guestPolicy } from '../src/guestSessions.js'
import { noteId } from '../src/validation.js'

test('normalises multilingual titles and preserves content exactly', () => {
  assert.deepEqual(validateNote({ title: ' \n你好 🌱 é \t', content: '  مرحبا\n🌱  ' }), {
    value: { title: '你好 🌱 é', content: '  مرحبا\n🌱  ' },
  })
  assert.equal(countCodePoints('🌱é'), 3)
})

test('validates exact Unicode title and content limits', () => {
  const note = { title: '🌱'.repeat(120), content: '界'.repeat(10_000) }
  assert.deepEqual(validateNote(note), { value: note })
  assert.equal(validateNote({ ...note, title: note.title + 'a' }).error.field, 'title')
  assert.equal(validateNote({ ...note, content: note.content + 'a' }).error.field, 'content')
})

test('rejects non-objects, missing fields, incorrect types and unexpected properties', () => {
  for (const input of [null, [], 42, 'text', true, Object.create({ title: 'a' })]) {
    assert.equal(typeof validateNote(input).error.message, 'string')
  }
  for (const input of [{}, { title: null, content: 'b' }, { title: [] }]) {
    assert.equal(validateNote(input).error.field, 'title')
  }
  for (const input of [{ title: 'a' }, { title: 'a', content: false }]) {
    assert.equal(validateNote(input).error.field, 'content')
  }
  assert.equal(validateNote({ title: 'a', content: 'b', id: 1 }).error.message, 'Only title and content are accepted.')
})

test('rejects blank fields, embedded title line separators, NUL and lone surrogates', () => {
  for (const invalid of ['\0', '\udc00', '\ud800', ' \t\n ']) {
    assert.equal(validateNote({ title: invalid, content: 'b' }).error.field, 'title')
    assert.equal(validateNote({ title: 'a', content: invalid }).error.field, 'content')
  }
  for (const separator of ['\r', '\n', '\v', '\f', '\u0085', '\u2028', '\u2029']) {
    assert.equal(validateNote({ title: `a${separator}b`, content: 'c' }).error.field, 'title')
  }
})

test('validates identifiers as decimal strings within the PostgreSQL integer range', () => {
  assert.equal(noteId('1'), 1)
  assert.equal(noteId('0042'), 42)
  assert.equal(noteId('2147483647'), 2_147_483_647)
  for (const invalid of [undefined, 1, '', '0', '-1', '1.5', '1e1', '１', '1\n', ' 1', '2147483648']) {
    assert.throws(() => noteId(invalid), { code: 'INVALID_ID', status: 400, field: 'id' })
  }
})

const direct = 'postgresql://test:placeholder@ep-unit.us-east-2.aws.neon.tech/zixnote'
const pooled = direct.replace('ep-unit.', 'ep-unit-pooler.')

test('recognises Neon pooled/direct targets and rejects unsafe or mismatched URLs', () => {
  assert.equal(databaseTarget(pooled).pooled, true)
  assert.equal(directDatabaseUrl(pooled, direct), direct)
  assert.throws(() => directDatabaseUrl(pooled, ''), /required/u)
  assert.throws(() => directDatabaseUrl(pooled, pooled), /direct endpoint/u)
  assert.throws(() => directDatabaseUrl(pooled, direct + '2'), /do not match/u)
  assert.throws(() => databaseTarget(direct + '?host=other.invalid'), /explicit PostgreSQL/u)
  assert.throws(() => databaseTarget('postgresql:///zixnote'), /explicit PostgreSQL/u)
})

test('prepares a lazy pool with verified TLS and optional channel binding', async () => {
  const pool = createPool(pooled + '?sslmode=require&application_name=zixnote&channel_binding=prefer')
  try {
    const options = new URL(pool.options.connectionString).searchParams
    assert.equal(options.get('sslmode'), 'verify-full')
    assert.equal(options.get('application_name'), 'zixnote')
    assert.equal(pool.options.enableChannelBinding, true)
    assert.equal(pool.options.max, 2)
    assert.equal(pool.options.idleTimeoutMillis, 10_000)
    assert.equal(pool.options.connectionTimeoutMillis, 8_000)
    assert.equal(pool.options.query_timeout, 5_000)
    assert.equal(pool.totalCount, 0)
    assert.throws(() => createPool(direct + '?sslmode=no-verify'), /verified TLS/u)
    assert.throws(() => createPool(direct + '?channel_binding=require'), /optional channel binding/u)
  } finally {
    await pool.end()
  }
})

test('requires a separately identified test endpoint and rejects known environment matches', () => {
  const environment = {
    TEST_DATABASE_URL: direct,
    TEST_DATABASE_HOST: 'ep-unit.us-east-2.aws.neon.tech',
    TEST_DATABASE_NAME: 'zixnote',
  }
  assert.equal(testDatabaseUrl(environment), direct)
  assert.throws(() => testDatabaseUrl({ DATABASE_URL: direct }), /separate test endpoint/u)
  assert.throws(() => testDatabaseUrl({ ...environment, TEST_DATABASE_NAME: 'other' }), /identity/u)
  assert.throws(() => testDatabaseUrl({ ...environment, DATABASE_URL: pooled }), /separate from development/u)
  assert.throws(() => testDatabaseUrl({ ...environment, PRODUCTION_DATABASE_URL: pooled }), /separate from development/u)
})

test('guest policy requires canonical origins for its explicit security mode', () => {
  const local = guestPolicy()
  assert.equal(local.secure, false)
  assert.ok(local.origins.has('http://localhost:5173'))
  assert.ok(local.origins.has('http://127.0.0.1:3001'))
  assert.equal(local.origins.has('http://zixnote.netlify.app'), false)
  const hosted = guestPolicy({ mode: 'https', origins: 'https://one.example.net, https://two.example.net' })
  assert.equal(hosted.secure, true)
  assert.equal(hosted.cookieName, '__Host-zixnote-guest')
  assert.deepEqual([...hosted.origins], ['https://one.example.net', 'https://two.example.net'])
  for (const settings of [
    { mode: 'auto' }, { mode: 'https' }, { mode: 'https', origins: 'http://one.example.net' },
    { mode: 'https', origins: 'https://one.example.net/' }, { origins: 'http://one.example.net' },
    { origins: 'http://localhost:5173, *' },
  ]) assert.throws(() => guestPolicy(settings), /ZIXNOTE_GUEST/u)
})

test('rejects incompatible schema metadata even when the table exists', async () => {
  const column = (name, type, metadata) => ({
    column_name: name, data_type: type, is_nullable: 'NO', ...metadata,
  })
  const columns = [
    column('id', 'integer', { is_identity: 'YES', identity_generation: 'ALWAYS' }),
    column('title', 'character varying', { character_maximum_length: '120' }),
    column('content', 'text'),
    ...['created_at', 'updated_at'].map(name =>
      column(name, 'timestamp with time zone', { datetime_precision: '3', column_default: 'now()' }),
    ),
  ]
  const constraints = [
    { type: 'p', valid: true, definition: 'PRIMARY KEY (id)' },
    { type: 'c', valid: true, expression: '((char_length(btrim((title)::text)) >= 1) AND (char_length(btrim((title)::text)) <= 120))' },
    { type: 'c', valid: true, expression: '(char_length(btrim(content)) >= 1)' },
    { type: 'c', valid: true, expression: '(char_length(content) <= 10000)' },
  ]
  function catalogue(table, checks) {
    return { query: async sql => ({ rows: sql.includes('information_schema.columns') ? table : checks }) }
  }

  await verifySchema(catalogue(columns, constraints))
  await assert.rejects(
    verifySchema(catalogue([{ ...columns[0], identity_generation: 'BY DEFAULT' }, ...columns.slice(1)], constraints)),
    /generation/u,
  )
  await assert.rejects(
    verifySchema(catalogue(columns, [...constraints.slice(0, -1), { ...constraints.at(-1), valid: false }])),
    /constraints/u,
  )

  const workspaceColumns = [
    column('id', 'uuid'), column('token_hash', 'bytea'),
    column('created_at', 'timestamp with time zone', { datetime_precision: 0, column_default: 'now()' }),
    column('expires_at', 'timestamp with time zone', { datetime_precision: 0 }),
  ]
  const workspaceConstraints = [
    constraints[0],
    { type: 'u', valid: true, definition: 'UNIQUE (token_hash)' },
    { type: 'c', valid: true, expression: '(octet_length(token_hash) = 32)' },
    { type: 'c', valid: true, expression: '(expires_at > created_at)' },
  ]
  function guestCatalogue({ foreign_key = true, retrieval_index = true, guestConstraints = workspaceConstraints } = {}) {
    return { async query(sql, values) {
      if (!values) return { rows: [{ foreign_key, retrieval_index }] }
      if (sql.includes('information_schema.columns')) {
        return { rows: values[0] === 'guest_workspaces' ? workspaceColumns : [...columns, column('workspace_id', 'uuid')] }
      }
      return { rows: values[0] === 'public.guest_workspaces' ? guestConstraints : constraints }
    } }
  }
  await verifyGuestSchema(guestCatalogue())
  await assert.rejects(verifyGuestSchema(guestCatalogue({ foreign_key: false })), /ownership/u)
  await assert.rejects(verifyGuestSchema(guestCatalogue({ retrieval_index: false })), /retrieval index/u)
  await assert.rejects(verifyGuestSchema(guestCatalogue({ guestConstraints: workspaceConstraints.slice(0, -1) })), /workspace constraints/u)
})
