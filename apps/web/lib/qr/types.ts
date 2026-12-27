export type PdfRecord = {
  id: string
  shortId: string
  originalName: string
  pdfPath: string
  qrPath: string
  size: number
  createdAt: string
}

export type UrlRecord = {
  id: string
  url: string
  qrPath: string
  createdAt: string
}

// PDFs and URLs live in separate tables but share one list on screen.
export type QrRecord =
  (PdfRecord & { kind: "pdf" }) | (UrlRecord & { kind: "url" })

export type PendingUploadState =
  | { phase: "uploading"; loaded: number; total: number }
  | { phase: "error"; message: string; canRetry: boolean }

export type PendingUpload = {
  id: string
  file: File
  controller: AbortController | null
  state: PendingUploadState
}
