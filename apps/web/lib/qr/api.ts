import { recordEndpoint } from "@/lib/qr/record"
import type { PdfRecord, QrRecord, UrlRecord } from "@/lib/qr/types"

async function fetchList<T>(path: string): Promise<T[]> {
  const res = await fetch(path)
  if (!res.ok) throw new Error(`GET ${path} ${res.status}`)
  return res.json()
}

// PDFs and URLs together, newest first.
export async function fetchRecords(): Promise<QrRecord[]> {
  const [pdfs, urls] = await Promise.all([
    fetchList<PdfRecord>("/api/pdfs"),
    fetchList<UrlRecord>("/api/urls"),
  ])
  const all: QrRecord[] = [
    ...pdfs.map((pdf) => ({ ...pdf, kind: "pdf" as const })),
    ...urls.map((url) => ({ ...url, kind: "url" as const })),
  ]
  // ISO dates sort correctly as plain strings.
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function createUrlRecord(url: string): Promise<QrRecord> {
  const res = await fetch("/api/urls", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error ?? "No se pudo generar el código QR.")
  }
  return { ...(data as UrlRecord), kind: "url" }
}

export async function deleteRecord(record: QrRecord): Promise<void> {
  const res = await fetch(recordEndpoint(record), { method: "DELETE" })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new Error(data.error ?? "No se pudo eliminar.")
  }
}
