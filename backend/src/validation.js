import { validateNote } from '../../shared/noteRules.js'
import { apiError } from './middleware/errors.js'

export function noteId(value) {
  if (typeof value !== 'string' || !value || /[^0-9]/u.test(value)
      || Number(value) < 1 || Number(value) > 2_147_483_647) {
    throw apiError(400, 'INVALID_ID', 'Enter a positive integer note ID.', 'id')
  }
  return Number(value)
}

export function noteBody(input) {
  const result = validateNote(input)
  if (result.error) {
    throw apiError(400, 'VALIDATION_ERROR', result.error.message, result.error.field)
  }
  return result.value
}
