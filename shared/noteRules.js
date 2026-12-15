export const MAX_TITLE_CODE_POINTS = 120
export const MAX_CONTENT_CODE_POINTS = 10_000

export function countCodePoints(value) {
  return [...value].length
}

export function validateNote(input) {
  if (!input || typeof input !== 'object' || Object.getPrototypeOf(input) !== Object.prototype) {
    return { error: { message: 'Send a JSON object with a title and content.' } }
  }
  if (Object.keys(input).some(key => key !== 'title' && key !== 'content')) {
    return { error: { message: 'Only title and content are accepted.' } }
  }

  for (const field of ['title', 'content']) {
    const label = field === 'title' ? 'Title' : 'Content'
    if (!Object.hasOwn(input, field) || typeof input[field] !== 'string') {
      return { error: { field, message: `${label} must be a string.` } }
    }
    if (/[\u0000\uD800-\uDFFF]/u.test(input[field])) {
      return { error: { field, message: `${label} contains an invalid character.` } }
    }
  }

  const title = input.title.trim()
  if (!title || countCodePoints(title) > MAX_TITLE_CODE_POINTS) {
    return { error: { field: 'title', message: 'Enter a title of 1 to 120 characters.' } }
  }
  if (/[\r\n\v\f\u0085\u2028\u2029]/u.test(title)) {
    return { error: { field: 'title', message: 'Enter the title on a single line.' } }
  }

  const { content } = input
  if (!content.trim() || countCodePoints(content) > MAX_CONTENT_CODE_POINTS) {
    return { error: { field: 'content', message: 'Enter content of 1 to 10,000 characters with some non-whitespace text.' } }
  }

  return { value: { title, content } }
}
