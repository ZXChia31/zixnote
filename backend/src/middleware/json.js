import express from 'express'
import { apiError } from './errors.js'

const utf8 = new TextDecoder('utf-8', { fatal: true })

export const json = express.json({
  limit: 128 * 1024,
  strict: false,
  inflate: false,
  verify(_req, _res, bytes) {
    utf8.decode(bytes)
  },
})

export function requireJson(req, _res, next) {
  const [mediaType, ...options] = (req.get('Content-Type') ?? '').toLowerCase().split(';')
  const charset = options.find(option => /^\s*charset\s*=/u.test(option))
  if (mediaType.trim() !== 'application/json' || (charset && !/^\s*charset\s*=\s*(utf-8|"utf-8")\s*$/u.test(charset))) {
    throw apiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Send uncompressed UTF-8 application/json.')
  }
  next()
}

export function requireEmptyBody(req, _res, next) {
  if (req.get('Content-Type') || req.get('Transfer-Encoding') || Number(req.get('Content-Length') ?? 0) !== 0) {
    throw apiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Send DELETE without a request body.')
  }
  next()
}
