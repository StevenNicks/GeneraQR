export function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleString("es-ES", {
    dateStyle: "medium",
    timeStyle: "short",
  })
}

// A plain CSS/text ellipsis truncates from the end, which on a long file
// name cuts off the ".pdf" extension — the one part that tells you what
// kind of file it is. Truncate the middle of the base name instead, always
// keeping the extension visible.
export function truncateFileName(name: string, maxLength = 40): string {
  if (name.length <= maxLength) return name

  const extMatch = name.match(/\.[a-z0-9]+$/i)
  const ext = extMatch ? extMatch[0] : ""
  const base = ext ? name.slice(0, -ext.length) : name

  const keep = maxLength - ext.length - 1
  if (keep <= 0) return `${name.slice(0, maxLength - 1)}…`

  return `${base.slice(0, keep)}…${ext}`
}
