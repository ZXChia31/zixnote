export const MAX_TITLE_CODE_POINTS = 120
export const MAX_CONTENT_CODE_POINTS = 10_000

export function countCodePoints(value) {
  return [...value].length
}
