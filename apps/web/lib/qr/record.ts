import { formatSize } from "@/lib/qr/format"
import type { QrRecord } from "@/lib/qr/types"

// What the list, the search and the dialogs show as the record's name.
export function recordName(record: QrRecord): string {
  return record.kind === "pdf"
    ? record.originalName
    : record.url.replace(/^https?:\/\//, "").replace(/\/$/, "")
}

// The link the QR encodes: a PDF goes through this app's short redirect, a
// URL is encoded as-is.
export function recordLink(record: QrRecord): string {
  return record.kind === "pdf"
    ? `${window.location.origin}/r/${record.shortId}`
    : record.url
}

export function recordEndpoint(record: QrRecord): string {
  return `/api/${record.kind === "pdf" ? "pdfs" : "urls"}/${record.id}`
}

// The short description shown next to the date.
export function recordDetails(record: QrRecord): string {
  return record.kind === "pdf" ? formatSize(record.size) : "Enlace"
}
