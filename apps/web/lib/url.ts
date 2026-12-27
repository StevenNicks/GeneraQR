// Shared by the form and the API route, so both accept exactly the same input.

// Longer URLs produce a symbol too dense to scan comfortably.
export const MAX_URL_LENGTH = 1500

// Returns the URL to encode, or null if the input isn't a usable web address.
// A missing scheme is assumed to be https ("ejemplo.com" is what people type).
export function normalizeUrl(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed || /\s/.test(trimmed)) return null

  const hasScheme = /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(trimmed)

  let url: URL
  try {
    url = new URL(hasScheme ? trimmed : `https://${trimmed}`)
  } catch {
    return null
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return null
  if (!url.hostname.includes(".") && url.hostname !== "localhost") return null
  if (url.href.length > MAX_URL_LENGTH) return null

  return url.href
}
