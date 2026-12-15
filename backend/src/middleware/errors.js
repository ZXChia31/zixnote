class ApplicationError extends Error {
  constructor(status, code, message, field) {
    super(message)
    this.status = status
    this.code = code
    this.field = field
  }
}

export function apiError(status, code, message, field) {
  return new ApplicationError(status, code, message, field)
}

export function storageUnavailable() {
  return apiError(503, 'SERVICE_UNAVAILABLE', 'Note storage is currently unavailable. Please try again later.')
}

const databaseUnavailable = new Set([
  '28P01', '28000', '3D000', '3F000', '42501', '42P01', '53300', '57014', '57P01', '57P02', '57P03',
  'ECONNREFUSED', 'ECONNRESET', 'EPIPE', 'ENETUNREACH', 'EHOSTUNREACH', 'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN',
  'CERT_HAS_EXPIRED', 'ERR_TLS_CERT_ALTNAME_INVALID', 'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
  'DEPTH_ZERO_SELF_SIGNED_CERT', 'SELF_SIGNED_CERT_IN_CHAIN', 'UNABLE_TO_GET_ISSUER_CERT_LOCALLY',
])

export function isDatabaseUnavailable(error) {
  return databaseUnavailable.has(error.code)
    || /^08[A-Z\d]{3}$/u.test(error.code ?? '')
    || [
      'Query read timeout', 'timeout exceeded when trying to connect',
      'Connection terminated due to connection timeout', 'Connection terminated unexpectedly',
    ].includes(error.message)
}

export function handleApiError(error, _req, res, next) {
  if (res.headersSent) return next(error)

  let failure = error
  if (error.type === 'entity.too.large') {
    failure = apiError(413, 'PAYLOAD_TOO_LARGE', 'JSON request bodies are limited to 128 KiB.')
  } else if (['charset.unsupported', 'encoding.unsupported'].includes(error.type)) {
    failure = apiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Send uncompressed UTF-8 application/json.')
  } else if (error instanceof URIError) {
    failure = apiError(400, 'INVALID_ID', 'Enter a positive integer note ID.', 'id')
  } else if (['entity.parse.failed', 'entity.verify.failed', 'request.size.invalid', 'request.aborted'].includes(error.type)) {
    failure = apiError(400, 'INVALID_JSON', 'Send a valid UTF-8 JSON body.')
  } else if (!(error instanceof ApplicationError)) {
    console.error('Zixnote encountered an unexpected API error.')
    failure = apiError(500, 'INTERNAL_ERROR', 'An unexpected error occurred.')
  }
  const { status, code, message, field } = failure
  res.status(status).json({ error: { code, message, field } })
}
