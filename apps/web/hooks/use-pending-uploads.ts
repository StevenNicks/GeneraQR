import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react"

import { toast } from "sonner"

import { truncateFileName } from "@/lib/qr/format"
import type { PendingUpload, QrRecord } from "@/lib/qr/types"
import {
  MIN_VISIBLE_UPLOAD_MS,
  generateId,
  sleep,
  uploadPdf,
  validateFile,
} from "@/lib/qr/upload"

async function runUpload(
  id: string,
  file: File,
  controller: AbortController,
  setPendingUploads: Dispatch<SetStateAction<PendingUpload[]>>,
  setRecords: Dispatch<SetStateAction<QrRecord[]>>
) {
  const startedAt = Date.now()
  let realLoaded = 0
  let realTotal = file.size

  function setUploading(loaded: number, total: number) {
    setPendingUploads((prev) =>
      prev.map((upload) =>
        upload.id === id
          ? { ...upload, state: { phase: "uploading", loaded, total } }
          : upload
      )
    )
  }

  const ticker = setInterval(() => {
    const elapsed = Date.now() - startedAt
    const realPct = realTotal > 0 ? (realLoaded / realTotal) * 100 : 0
    const timeCapPct = Math.min(100, (elapsed / MIN_VISIBLE_UPLOAD_MS) * 100)
    const displayPct =
      elapsed < MIN_VISIBLE_UPLOAD_MS ? Math.min(realPct, timeCapPct) : realPct
    setUploading(Math.round((displayPct / 100) * realTotal), realTotal)
  }, 100)

  try {
    const record = await uploadPdf(
      file,
      (loaded, total) => {
        realLoaded = loaded
        realTotal = total
      },
      controller.signal
    )

    const elapsed = Date.now() - startedAt
    if (elapsed < MIN_VISIBLE_UPLOAD_MS) {
      await sleep(MIN_VISIBLE_UPLOAD_MS - elapsed)
    }

    clearInterval(ticker)
    setRecords((prev) => [{ ...record, kind: "pdf" }, ...prev])
    setPendingUploads((prev) => prev.filter((upload) => upload.id !== id))
    toast.success(`"${truncateFileName(record.originalName, 40)}" se subió`)
  } catch (err) {
    clearInterval(ticker)
    if (err instanceof DOMException && err.name === "AbortError") {
      setPendingUploads((prev) => prev.filter((upload) => upload.id !== id))
      return
    }
    setPendingUploads((prev) =>
      prev.map((upload) =>
        upload.id === id
          ? {
              ...upload,
              controller: null,
              state: {
                phase: "error",
                message:
                  err instanceof Error
                    ? err.message
                    : "Ocurrió un error inesperado.",
                canRetry: true,
              },
            }
          : upload
      )
    )
  }
}

export function usePendingUploads(
  setRecords: Dispatch<SetStateAction<QrRecord[]>>
) {
  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([])
  const pendingUploadsRef = useRef<PendingUpload[]>([])

  useEffect(() => {
    pendingUploadsRef.current = pendingUploads
  }, [pendingUploads])

  useEffect(() => {
    return () => {
      pendingUploadsRef.current.forEach((upload) => upload.controller?.abort())
    }
  }, [])

  function addPendingUpload(file: File) {
    const id = generateId()
    const validation = validateFile(file)

    if (validation) {
      setPendingUploads((prev) => [
        ...prev,
        {
          id,
          file,
          controller: null,
          state: {
            phase: "error",
            message: validation.message,
            canRetry: false,
          },
        },
      ])
      return
    }

    const controller = new AbortController()
    setPendingUploads((prev) => [
      ...prev,
      {
        id,
        file,
        controller,
        state: { phase: "uploading", loaded: 0, total: file.size },
      },
    ])
    void runUpload(id, file, controller, setPendingUploads, setRecords)
  }

  function handleFilesSelected(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) {
      return
    }
    Array.from(fileList).forEach(addPendingUpload)
  }

  function retryUpload(upload: PendingUpload) {
    const controller = new AbortController()
    setPendingUploads((prev) =>
      prev.map((item) =>
        item.id === upload.id
          ? {
              ...item,
              controller,
              state: { phase: "uploading", loaded: 0, total: upload.file.size },
            }
          : item
      )
    )
    void runUpload(
      upload.id,
      upload.file,
      controller,
      setPendingUploads,
      setRecords
    )
  }

  function removePendingUpload(upload: PendingUpload) {
    upload.controller?.abort()
    setPendingUploads((prev) => prev.filter((item) => item.id !== upload.id))
  }

  return {
    pendingUploads,
    handleFilesSelected,
    retryUpload,
    removePendingUpload,
  }
}
