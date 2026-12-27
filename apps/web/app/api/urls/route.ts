import { put } from "@vercel/blob"

import { QR_PREFIX, sanitizeFileBaseName } from "@/lib/pdf-store"
import { renderStyledQrPng } from "@/lib/qr-style"
import { normalizeUrl } from "@/lib/url"
import { createUrlRecord, readUrlRecords } from "@/lib/url-store"

export const runtime = "nodejs"

export async function GET() {
  const records = await readUrlRecords()
  return Response.json(records)
}

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null)
  const input =
    typeof body === "object" && body !== null && "url" in body ? body.url : null
  const url = typeof input === "string" ? normalizeUrl(input) : null

  if (!url) {
    return Response.json({ error: "La URL no es válida." }, { status: 400 })
  }

  // Dense symbols need more pixels per module to stay crisp.
  const qrBuffer = renderStyledQrPng(url, url.length > 300 ? 1024 : 512)

  const baseName = sanitizeFileBaseName(new URL(url).hostname)
  const qrBlob = await put(`${QR_PREFIX}${baseName}.png`, qrBuffer, {
    access: "public",
    addRandomSuffix: true,
    contentType: "image/png",
  })

  const record = await createUrlRecord({ url, qrPath: qrBlob.url })

  return Response.json(record, { status: 201 })
}
