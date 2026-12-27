"use client"

import { useEffect, useState } from "react"

import { Spinner } from "@workspace/ui/components/spinner"
import { cn } from "@workspace/ui/lib/utils"

const QR_IMAGE_RETRY_DELAYS_MS = [500, 1000, 2000, 3000]

// Right after upload, the QR PNG can take a moment to become fetchable from
// Vercel Blob's CDN. A plain <img> has no retry, so opening the dialog
// immediately can show a broken image until the dialog is closed and
// reopened (which remounts the element). Retry with backoff instead, and
// show a spinner while waiting.
export function QrImage({ src, alt }: { src: string; alt: string }) {
  const [attempt, setAttempt] = useState(0)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setAttempt(0)
    setLoaded(false)
    setFailed(false)
  }, [src])

  return (
    <div className="relative flex size-56 items-center justify-center rounded-[12%] border border-border">
      {!failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={attempt}
          src={attempt === 0 ? src : `${src}?retry=${attempt}`}
          alt={alt}
          width={224}
          height={224}
          className={cn("size-56 object-contain", !loaded && "invisible")}
          onLoad={() => setLoaded(true)}
          onError={() => {
            if (attempt < QR_IMAGE_RETRY_DELAYS_MS.length) {
              setTimeout(
                () => setAttempt((prev) => prev + 1),
                QR_IMAGE_RETRY_DELAYS_MS[attempt]
              )
            } else {
              setFailed(true)
            }
          }}
        />
      ) : (
        <span className="px-4 text-center text-xs text-muted-foreground">
          No se pudo cargar el código QR. Cierra y vuelve a abrir para
          reintentar.
        </span>
      )}
      {!failed && !loaded ? (
        <div className="absolute inset-0 flex items-center justify-center rounded-[12%] bg-card">
          <Spinner />
        </div>
      ) : null}
    </div>
  )
}
