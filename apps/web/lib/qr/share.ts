import { toast } from "sonner"

import { recordName } from "@/lib/qr/record"
import type { QrRecord } from "@/lib/qr/types"

// Shares the record's short link. `navigator.share({ url })` opens the
// OS-native "send to" sheet on devices that support it; elsewhere (desktop
// browsers, or a non-secure origin such as the LAN IP) it falls back to
// copying the link to the clipboard.
export async function shareRecordUrl(url: string, title: string) {
  if (navigator.share) {
    try {
      await navigator.share({ title, url })
      return
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return
    }
  }

  try {
    await navigator.clipboard.writeText(url)
    toast.success("Enlace copiado al portapapeles")
  } catch {
    toast.error("No se pudo copiar el enlace")
  }
}

// Shares the QR PNG itself (e.g. to forward for someone else to scan).
// Falls back to opening the image in a new tab — from there it can be
// long-pressed/saved — instead of silently doing nothing.
export async function shareRecordQrImage(record: QrRecord) {
  const name = recordName(record)

  if (navigator.share) {
    try {
      const response = await fetch(record.qrPath)
      const blob = await response.blob()
      const file = new File(
        [blob],
        `qr-${name.replace(/\.pdf$/i, "").replace(/[\\/?%*:|"<>]+/g, "-")}.png`,
        { type: blob.type || "image/png" }
      )

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: name })
        return
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return
    }
  }

  window.open(record.qrPath, "_blank", "noopener,noreferrer")
}
