import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { apiError } from './middleware/errors.js'

const loopbackHosts = ['localhost', '127.0.0.1', '[::1]']
const loopbackOrigins = loopbackHosts.flatMap(host => [3000, 3001, 5173].map(port => `http://${host}:${port}`))
const credentialPattern = /^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/u

export function guestPolicy({ mode = 'loopback', origins } = {}) {
  if (mode !== 'loopback' && mode !== 'https') throw new Error('Set ZIXNOTE_GUEST_MODE to loopback or https.')
  const secure = mode === 'https'
  const trustedOrigins = origins === undefined && !secure ? loopbackOrigins : (origins ?? '').split(',').map(value => value.trim())
  for (const origin of trustedOrigins) {
    const url = URL.parse(origin)
    if (!url || url.origin !== origin || url.protocol !== (secure ? 'https:' : 'http:')
        || (!secure && !loopbackHosts.includes(url.hostname))) {
      throw new Error('Configure exact allowed origins in ZIXNOTE_GUEST_ORIGINS for the selected guest mode.')
    }
  }
  return { secure, origins: new Set(trustedOrigins), cookieName: secure ? '__Host-zixnote-guest' : 'zixnote-guest-local' }
}

function contextFor(id) {
  // A stale-page precondition only. The cookie lookup supplies the actual workspace.
  return createHash('sha256').update(`zixnote:workspace:${id}`).digest('base64url')
}

export function guestSessions(query, policy) {
  function checkOrigin(req, _res, next) {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !policy.origins.has(req.get('Origin'))) {
      throw apiError(403, 'ORIGIN_NOT_ALLOWED', 'This request must come from the Zixnote site.')
    }
    next()
  }

  async function findWorkspace(req) {
    const prefix = `${policy.cookieName}=`
    const cookies = (req.get('Cookie') ?? '').split(';').map(cookie => cookie.trim()).filter(cookie => cookie.startsWith(prefix))
    const token = cookies[0]?.slice(prefix.length)
    if (cookies.length !== 1 || !credentialPattern.test(token)) return undefined
    const hash = createHash('sha256').update(token).digest()
    const { rows } = await query(
      'SELECT id FROM public.guest_workspaces WHERE token_hash = $1 AND expires_at > CURRENT_TIMESTAMP',
      [hash],
    )
    return rows[0]
  }

  async function bootstrap(req, res) {
    if (!req.body || Object.getPrototypeOf(req.body) !== Object.prototype || Object.keys(req.body).length) {
      throw apiError(400, 'VALIDATION_ERROR', 'Send an empty JSON object to open a guest workspace.')
    }
    let workspace = await findWorkspace(req)
    if (!workspace) {
      const token = randomBytes(32).toString('base64url')
      const hash = createHash('sha256').update(token).digest()
      const { rows } = await query(
        `INSERT INTO public.guest_workspaces (id, token_hash, expires_at)
         VALUES ($1, $2, CURRENT_TIMESTAMP + INTERVAL '2160 hours') RETURNING id, expires_at`,
        [randomUUID(), hash],
      )
      workspace = rows[0]
      res.cookie(policy.cookieName, token, {
        httpOnly: true, sameSite: 'strict', secure: policy.secure, path: '/', expires: workspace.expires_at,
      })
    }
    res.json({ context: contextFor(workspace.id) })
  }

  async function requireWorkspace(req, _res, next) {
    const workspace = await findWorkspace(req)
    if (!workspace) throw apiError(401, 'WORKSPACE_REQUIRED', 'Open a guest workspace to continue.')
    if (req.get('X-Zixnote-Workspace-Context') !== contextFor(workspace.id)) {
      throw apiError(409, 'WORKSPACE_CHANGED', 'This tab needs to reconnect to its guest workspace.')
    }
    req.workspaceId = workspace.id
    next()
  }

  return { checkOrigin, bootstrap, requireWorkspace }
}
