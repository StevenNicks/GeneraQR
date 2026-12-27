"use client"

import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from "react"
import {
  CheckIcon,
  CircleAlertIcon,
  CircleHelpIcon,
  FileWarningIcon,
  GlobeIcon,
  LinkIcon,
  QrCodeIcon,
  RefreshCwIcon,
  SearchIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"

import { PDF } from "@react-symbols/icons/files"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog"
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from "@workspace/ui/components/attachment"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@workspace/ui/components/drawer"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Input } from "@workspace/ui/components/input"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Spinner } from "@workspace/ui/components/spinner"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { toast } from "sonner"
import { cn } from "@workspace/ui/lib/utils"

import { FadeArc } from "@/components/fade-arc"
import { useMediaQuery } from "@/hooks/use-media-query"
import { MAX_URL_LENGTH, normalizeUrl } from "@/lib/url"

type PdfRecord = {
  id: string
  shortId: string
  originalName: string
  pdfPath: string
  qrPath: string
  size: number
  createdAt: string
}

type UrlRecord = {
  id: string
  url: string
  qrPath: string
  createdAt: string
}

// PDFs and URLs live in separate tables but share one list on screen.
type QrRecord = (PdfRecord & { kind: "pdf" }) | (UrlRecord & { kind: "url" })

// What the list, the search and the dialogs show as the record's name.
function recordName(record: QrRecord): string {
  return record.kind === "pdf"
    ? record.originalName
    : record.url.replace(/^https?:\/\//, "").replace(/\/$/, "")
}

// The link the QR encodes: a PDF goes through this app's short redirect, a
// URL is encoded as-is.
function recordLink(record: QrRecord): string {
  return record.kind === "pdf"
    ? `${window.location.origin}/r/${record.shortId}`
    : record.url
}

function recordEndpoint(record: QrRecord): string {
  return `/api/${record.kind === "pdf" ? "pdfs" : "urls"}/${record.id}`
}

async function fetchList<T>(path: string): Promise<T[]> {
  const res = await fetch(path)
  if (!res.ok) throw new Error(`GET ${path} ${res.status}`)
  return res.json()
}

type PendingUploadState =
  | { phase: "uploading"; loaded: number; total: number }
  | { phase: "error"; message: string; canRetry: boolean }

type PendingUpload = {
  id: string
  file: File
  controller: AbortController | null
  state: PendingUploadState
}

const MAX_SIZE_BYTES = 25 * 1024 * 1024
// Uploads on a fast local network finish almost instantly, which makes the
// progress animation barely visible. Stretch every upload to at least this
// long (real progress is never held back beyond it) so it reads clearly.
const MIN_VISIBLE_UPLOAD_MS = 1500

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("es-ES", {
    dateStyle: "medium",
    timeStyle: "short",
  })
}

// A plain CSS/text ellipsis truncates from the end, which on a long file
// name cuts off the ".pdf" extension — the one part that tells you what
// kind of file it is. Truncate the middle of the base name instead, always
// keeping the extension visible.
function truncateFileName(name: string, maxLength = 40): string {
  if (name.length <= maxLength) return name

  const extMatch = name.match(/\.[a-z0-9]+$/i)
  const ext = extMatch ? extMatch[0] : ""
  const base = ext ? name.slice(0, -ext.length) : name

  const keep = maxLength - ext.length - 1
  if (keep <= 0) return `${name.slice(0, maxLength - 1)}…`

  return `${base.slice(0, keep)}…${ext}`
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function generateId() {
  // crypto.randomUUID is only exposed in secure contexts (HTTPS/localhost),
  // so it's unavailable when the app is opened over HTTP via the LAN IP.
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

function validateFile(file: File): { message: string } | null {
  const isPdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")
  if (!isPdf) {
    return { message: "El archivo debe ser un PDF." }
  }
  if (file.size > MAX_SIZE_BYTES) {
    return { message: "El PDF supera el tamaño máximo permitido (25MB)." }
  }
  return null
}

function uploadPdf(
  file: File,
  onProgress: (loaded: number, total: number) => void,
  signal: AbortSignal
): Promise<PdfRecord> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    const formData = new FormData()
    formData.append("file", file)

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) {
        onProgress(event.loaded, event.total)
      }
    })

    xhr.addEventListener("load", () => {
      let data: unknown
      try {
        data = JSON.parse(xhr.responseText)
      } catch {
        reject(new Error("Respuesta inválida del servidor."))
        return
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data as PdfRecord)
      } else {
        const message =
          typeof data === "object" && data !== null && "error" in data
            ? String((data as { error?: unknown }).error)
            : "No se pudo generar el código QR."
        reject(new Error(message))
      }
    })

    xhr.addEventListener("error", () =>
      reject(new Error("Error de red al subir el archivo."))
    )
    xhr.addEventListener("abort", () =>
      reject(new DOMException("Upload aborted", "AbortError"))
    )

    signal.addEventListener("abort", () => xhr.abort())

    xhr.open("POST", "/api/pdfs")
    xhr.send(formData)
  })
}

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

// Stacked, fading file rows — echoes the app's own Attachment rows so the
// empty state reads as "your files will look like this" rather than a
// generic stock illustration.
function StackedCardsIllustration() {
  return (
    <div className="relative h-24 w-52" aria-hidden="true">
      <div className="absolute inset-x-6 top-0 h-6 rounded-t-lg border border-border/50 bg-muted/60 dark:bg-muted/30" />
      <div className="absolute inset-x-3 top-3 h-6 rounded-t-lg border border-border/60 bg-muted/80 dark:bg-muted/50" />
      <div className="absolute inset-x-0 top-6 flex h-16 items-center gap-3 rounded-lg border border-border bg-card px-4 shadow-sm">
        <div className="size-8 shrink-0 rounded bg-muted" />
        <div className="flex flex-1 flex-col gap-1.5">
          <div className="h-2.5 w-3/4 rounded bg-muted" />
          <div className="h-2 w-1/2 rounded bg-muted/60" />
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-linear-to-b from-card/0 via-card/60 to-card" />
    </div>
  )
}

const QR_IMAGE_RETRY_DELAYS_MS = [500, 1000, 2000, 3000]

// Right after upload, the QR PNG can take a moment to become fetchable from
// Vercel Blob's CDN. A plain <img> has no retry, so opening the dialog
// immediately can show a broken image until the dialog is closed and
// reopened (which remounts the element). Retry with backoff instead, and
// show a spinner while waiting.
function QrImage({ src, alt }: { src: string; alt: string }) {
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

// Shares the record's short link. `navigator.share({ url })` opens the
// OS-native "send to" sheet on devices that support it; elsewhere (desktop
// browsers, or a non-secure origin such as the LAN IP) it falls back to
// copying the link to the clipboard.
async function shareRecordUrl(url: string, title: string) {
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
async function shareRecordQrImage(record: QrRecord) {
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

export function QrGenerator() {
  const [records, setRecords] = useState<QrRecord[]>([])
  const [isLoadingList, setIsLoadingList] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set())

  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([])
  const [isDraggingOver, setIsDraggingOver] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<QrRecord | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  // Bottom sheet on phones, centered dialog from tablet up — matches
  // Tailwind's own `sm` breakpoint so it lines up with the rest of the
  // page's responsive classes.
  const isDesktop = useMediaQuery("(min-width: 640px)")

  const fileInputRef = useRef<HTMLInputElement>(null)
  const pendingUploadsRef = useRef<PendingUpload[]>([])
  const searchInputRef = useRef<HTMLInputElement>(null)

  const [urlInput, setUrlInput] = useState("")
  const [urlError, setUrlError] = useState<string | null>(null)
  const [isCreatingUrl, setIsCreatingUrl] = useState(false)

  // Cmd/Ctrl+F jumps straight to the search field (matches the ⌘F hint
  // shown next to it), taking over the browser's own "find in page" since
  // this list is the thing worth searching on this page.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "f") {
        event.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  useEffect(() => {
    Promise.all([
      fetchList<PdfRecord>("/api/pdfs"),
      fetchList<UrlRecord>("/api/urls"),
    ])
      .then(([pdfs, urls]) => {
        const all: QrRecord[] = [
          ...pdfs.map((pdf) => ({ ...pdf, kind: "pdf" as const })),
          ...urls.map((url) => ({ ...url, kind: "url" as const })),
        ]
        // ISO dates sort correctly as plain strings.
        setRecords(all.sort((a, b) => b.createdAt.localeCompare(a.createdAt)))
      })
      .catch(() => setListError("No se pudo cargar la lista de códigos QR."))
      .finally(() => setIsLoadingList(false))
  }, [])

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

  async function handleUrlSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const url = normalizeUrl(urlInput)
    if (!url) {
      setUrlError("Escribe una URL válida, por ejemplo ejemplo.com.")
      return
    }

    setUrlError(null)
    setIsCreatingUrl(true)
    try {
      const res = await fetch("/api/urls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error ?? "No se pudo generar el código QR.")
      }
      setRecords((prev) => [{ ...(data as UrlRecord), kind: "url" }, ...prev])
      setUrlInput("")
      toast.success("Código QR generado")
    } catch (err) {
      setUrlError(
        err instanceof Error ? err.message : "No se pudo generar el código QR."
      )
    } finally {
      setIsCreatingUrl(false)
    }
  }

  async function handleDelete(record: QrRecord) {
    setDeletingIds((prev) => new Set(prev).add(record.id))
    try {
      const res = await fetch(recordEndpoint(record), { method: "DELETE" })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error ?? "No se pudo eliminar.")
      }
      setRecords((prev) => prev.filter((r) => r.id !== record.id))
      toast(`"${truncateFileName(recordName(record), 40)}" se eliminó`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo eliminar.")
    } finally {
      setDeletingIds((prev) => {
        const next = new Set(prev)
        next.delete(record.id)
        return next
      })
    }
  }

  function toggleSelected(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  async function handleBulkDelete(ids: string[]) {
    setDeletingIds((prev) => {
      const next = new Set(prev)
      ids.forEach((id) => next.add(id))
      return next
    })

    const targets = records.filter((record) => ids.includes(record.id))
    const results = await Promise.allSettled(
      targets.map((record) =>
        fetch(recordEndpoint(record), { method: "DELETE" })
      )
    )

    const deletedIds = targets
      .filter((_, index) => {
        const result = results[index]
        return result?.status === "fulfilled" && result.value.ok
      })
      .map((record) => record.id)
    const failedCount = ids.length - deletedIds.length

    setRecords((prev) => prev.filter((r) => !deletedIds.includes(r.id)))
    setDeletingIds((prev) => {
      const next = new Set(prev)
      ids.forEach((id) => next.delete(id))
      return next
    })
    setSelectedIds(new Set())

    if (deletedIds.length > 0) {
      toast(
        deletedIds.length === 1
          ? "1 código QR se eliminó"
          : `${deletedIds.length} códigos QR se eliminaron`
      )
    }
    if (failedCount > 0) {
      toast.error(
        failedCount === 1
          ? "No se pudo eliminar 1 código QR."
          : `No se pudieron eliminar ${failedCount} códigos QR.`
      )
    }
  }

  const isBulkDeleting = Array.from(selectedIds).some((id) =>
    deletingIds.has(id)
  )
  const filteredRecords = searchQuery.trim()
    ? records.filter((record) =>
        recordName(record)
          .toLowerCase()
          .includes(searchQuery.trim().toLowerCase())
      )
    : records

  return (
    <div className="mx-auto flex h-dvh w-full max-w-2xl flex-col gap-3 overflow-hidden p-4 sm:p-6">
      <Card className="shrink-0">
        <CardHeader>
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
              <QrCodeIcon className="size-5" />
            </div>
            <div>
              <CardTitle className="text-xl sm:text-2xl">GeneraQR</CardTitle>
              <CardDescription>
                Genera códigos QR para tus PDF o para cualquier enlace.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="pdf">
            <TabsList>
              <TabsTrigger value="pdf">
                <PDF />
                PDF
              </TabsTrigger>
              <TabsTrigger value="url">
                <GlobeIcon />
                URL
              </TabsTrigger>
            </TabsList>
            <TabsContent value="pdf" className="flex flex-col gap-3">
              <div
                onDragOver={(event) => {
                  event.preventDefault()
                  setIsDraggingOver(true)
                }}
                onDragLeave={() => setIsDraggingOver(false)}
                onDrop={(event) => {
                  event.preventDefault()
                  setIsDraggingOver(false)
                  handleFilesSelected(event.dataTransfer.files)
                }}
              >
                <Empty
                  className={cn(
                    "gap-3 border border-dashed py-4 transition-colors",
                    isDraggingOver &&
                      "border-green-600 bg-green-600/5 dark:border-green-400 dark:bg-green-400/5"
                  )}
                >
                  <EmptyHeader className="gap-1.5">
                    <EmptyMedia>
                      <PDF className="size-8" />
                    </EmptyMedia>
                    <EmptyTitle>
                      Elige tus archivos o arrástralos aquí
                    </EmptyTitle>
                  </EmptyHeader>
                  <EmptyContent>
                    <Button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Buscar archivos
                    </Button>
                  </EmptyContent>
                </Empty>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  multiple
                  className="sr-only"
                  tabIndex={-1}
                  aria-hidden="true"
                  onChange={(event) => {
                    handleFilesSelected(event.target.files)
                    event.target.value = ""
                  }}
                />
              </div>

              {pendingUploads.length > 0 ? (
                <ScrollArea className="-mr-3 max-h-[62px] pr-3">
                  <div className="flex flex-col gap-4 p-0.5">
                    {pendingUploads.map((upload) => {
                      return (
                        <Attachment
                          key={upload.id}
                          state={upload.state.phase}
                          className="w-full"
                        >
                          <AttachmentMedia
                            className={
                              upload.state.phase === "error"
                                ? "bg-destructive/10 text-destructive"
                                : "bg-secondary text-secondary-foreground"
                            }
                          >
                            {upload.state.phase === "error" ? (
                              <FileWarningIcon />
                            ) : (
                              <FadeArc className="size-6 text-green-600 dark:text-green-400" />
                            )}
                          </AttachmentMedia>
                          <AttachmentContent>
                            <AttachmentTitle title={upload.file.name}>
                              {truncateFileName(upload.file.name)}
                            </AttachmentTitle>
                            <AttachmentDescription>
                              {upload.state.phase === "uploading"
                                ? `${formatSize(upload.state.loaded)} de ${formatSize(upload.state.total)}`
                                : upload.state.message}
                            </AttachmentDescription>
                          </AttachmentContent>
                          <AttachmentActions>
                            {upload.state.phase === "uploading" ? (
                              <AttachmentAction
                                type="button"
                                aria-label={`Cancelar subida de ${upload.file.name}`}
                                onClick={() => upload.controller?.abort()}
                              >
                                <XIcon />
                              </AttachmentAction>
                            ) : (
                              <>
                                {upload.state.canRetry ? (
                                  <AttachmentAction
                                    type="button"
                                    aria-label={`Reintentar subida de ${upload.file.name}`}
                                    onClick={() => retryUpload(upload)}
                                  >
                                    <RefreshCwIcon />
                                  </AttachmentAction>
                                ) : null}
                                <AttachmentAction
                                  type="button"
                                  aria-label={`Quitar ${upload.file.name}`}
                                  onClick={() => removePendingUpload(upload)}
                                >
                                  <XIcon />
                                </AttachmentAction>
                              </>
                            )}
                          </AttachmentActions>
                        </Attachment>
                      )
                    })}
                  </div>
                </ScrollArea>
              ) : null}
            </TabsContent>
            <TabsContent value="url">
              <form
                noValidate
                onSubmit={(event) => void handleUrlSubmit(event)}
                className="flex flex-col gap-2"
              >
                <div className="flex gap-2">
                  <Input
                    type="url"
                    inputMode="url"
                    autoComplete="url"
                    value={urlInput}
                    maxLength={MAX_URL_LENGTH}
                    disabled={isCreatingUrl}
                    onChange={(event) => {
                      setUrlInput(event.target.value)
                      setUrlError(null)
                    }}
                    placeholder="https://ejemplo.com"
                    aria-label="Dirección web"
                    aria-invalid={urlError !== null}
                    aria-describedby="url-help"
                    className="flex-1"
                  />
                  <Button
                    type="submit"
                    disabled={isCreatingUrl || !urlInput.trim()}
                  >
                    {isCreatingUrl ? <FadeArc /> : <QrCodeIcon />}
                    Generar
                  </Button>
                </div>
                <p
                  id="url-help"
                  role={urlError ? "alert" : undefined}
                  className={cn(
                    "text-xs",
                    urlError ? "text-destructive" : "text-muted-foreground"
                  )}
                >
                  {urlError ?? "El QR lleva directamente a esta dirección."}
                </p>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Card className="min-h-0 py-0">
        <CardHeader className="shrink-0 border-b py-2 pb-2!">
          {selectedIds.size > 0 ? (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Cancelar selección"
                  disabled={isBulkDeleting}
                  onClick={() => setSelectedIds(new Set())}
                >
                  <XIcon />
                </Button>
                <CardTitle>
                  {selectedIds.size}{" "}
                  {selectedIds.size === 1 ? "seleccionado" : "seleccionados"}
                </CardTitle>
              </div>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={isBulkDeleting}
                onClick={() => setBulkDeleteOpen(true)}
              >
                {isBulkDeleting ? <FadeArc /> : <Trash2Icon />}
                Eliminar
              </Button>
            </div>
          ) : (
            <div className="flex h-7 items-center gap-2">
              <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
              <Input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Buscar..."
                aria-label="Buscar códigos QR guardados"
                className="h-full flex-1 border-0 bg-transparent p-0 shadow-none focus-visible:ring-0 dark:bg-transparent"
              />
              {searchQuery ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Limpiar búsqueda"
                  onClick={() => setSearchQuery("")}
                >
                  <XIcon />
                </Button>
              ) : (
                <kbd className="hidden shrink-0 items-center gap-0.5 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-flex">
                  ⌘F
                </kbd>
              )}
            </div>
          )}
        </CardHeader>
        <CardContent className="flex min-h-0 flex-1 flex-col">
          {listError ? (
            <Alert variant="destructive">
              <AlertTitle>Ocurrió un problema</AlertTitle>
              <AlertDescription>{listError}</AlertDescription>
            </Alert>
          ) : isLoadingList ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          ) : records.length === 0 ? (
            <Empty className="py-12">
              <EmptyHeader>
                <EmptyMedia>
                  <StackedCardsIllustration />
                </EmptyMedia>
                <EmptyTitle>Sin códigos QR por ahora</EmptyTitle>
                <EmptyDescription>
                  Lo que generes arriba aparecerá aquí.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : filteredRecords.length === 0 ? (
            <Empty className="py-12">
              <EmptyHeader>
                <EmptyMedia>
                  <SearchIcon className="size-10" />
                </EmptyMedia>
                <EmptyTitle>Sin resultados</EmptyTitle>
                <EmptyDescription>
                  Ningún resultado coincide con &quot;{searchQuery.trim()}
                  &quot;.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSearchQuery("")}
                >
                  Limpiar búsqueda
                </Button>
              </EmptyContent>
            </Empty>
          ) : (
            <ScrollArea className="-mr-3 min-h-0 flex-1 pr-3">
              <div className="flex flex-col gap-1 p-0.5">
                {filteredRecords.map((record) => {
                  // Bottom sheet on phones, centered dialog from tablet up —
                  // same content either way, just a different shell.
                  const Root = isDesktop ? Dialog : Drawer
                  const Trigger = isDesktop ? DialogTrigger : DrawerTrigger
                  const Content = isDesktop ? DialogContent : DrawerContent
                  const Header = isDesktop ? DialogHeader : DrawerHeader
                  const Title = isDesktop ? DialogTitle : DrawerTitle
                  const Description = isDesktop
                    ? DialogDescription
                    : DrawerDescription
                  const Footer = isDesktop ? DialogFooter : DrawerFooter
                  const Close = isDesktop ? DialogClose : DrawerClose

                  const isSelected = selectedIds.has(record.id)
                  const isSelectionMode = selectedIds.size > 0
                  const isDeleting = deletingIds.has(record.id)
                  const name = recordName(record)
                  const details =
                    record.kind === "pdf" ? formatSize(record.size) : "Enlace"

                  return (
                    <Root
                      key={record.id}
                      {...(!isDesktop ? { showSwipeHandle: true } : {})}
                    >
                      <Attachment
                        state="done"
                        className={cn(
                          "w-full",
                          isSelected && "border-primary/50 bg-primary/5"
                        )}
                      >
                        <div className="relative z-20 shrink-0">
                          <AttachmentMedia
                            role="button"
                            tabIndex={isDeleting ? -1 : 0}
                            aria-pressed={isSelected}
                            aria-label={
                              isSelected
                                ? `Deseleccionar ${name}`
                                : `Seleccionar ${name}`
                            }
                            className={cn(
                              "bg-secondary text-secondary-foreground transition-opacity",
                              isDeleting ? "cursor-default" : "cursor-pointer",
                              isSelected && !isDeleting && "opacity-50"
                            )}
                            onClick={(event) => {
                              event.stopPropagation()
                              if (!isDeleting) toggleSelected(record.id)
                            }}
                            onKeyDown={(event) => {
                              if (
                                !isDeleting &&
                                (event.key === "Enter" || event.key === " ")
                              ) {
                                event.preventDefault()
                                toggleSelected(record.id)
                              }
                            }}
                          >
                            {record.kind === "pdf" ? (
                              <PDF className="size-5" />
                            ) : (
                              <GlobeIcon className="size-5" />
                            )}
                          </AttachmentMedia>
                          {isSelected ? (
                            <span className="pointer-events-none absolute -right-1 -bottom-1 flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-card">
                              <CheckIcon className="size-2.5" />
                            </span>
                          ) : null}
                        </div>
                        <AttachmentContent>
                          <AttachmentTitle title={name}>
                            {truncateFileName(name)}
                          </AttachmentTitle>
                          <div className="flex min-w-0 items-center gap-1.5">
                            <AttachmentDescription className="flex-1 shrink-0 truncate">
                              {details} · {formatDate(record.createdAt)}
                            </AttachmentDescription>
                          </div>
                        </AttachmentContent>
                        {!isSelectionMode ? (
                          <AttachmentActions>
                            <AttachmentAction
                              type="button"
                              aria-label={`Eliminar ${name}`}
                              disabled={deletingIds.has(record.id)}
                              onClick={() => setDeleteTarget(record)}
                            >
                              {deletingIds.has(record.id) ? (
                                <FadeArc />
                              ) : (
                                <XIcon />
                              )}
                            </AttachmentAction>
                          </AttachmentActions>
                        ) : null}
                        {isSelectionMode ? (
                          <button
                            type="button"
                            disabled={isDeleting}
                            className="absolute inset-0 z-10 outline-none disabled:pointer-events-none"
                            aria-label={
                              isSelected
                                ? `Deseleccionar ${name}`
                                : `Seleccionar ${name}`
                            }
                            onClick={() => toggleSelected(record.id)}
                          />
                        ) : (
                          <Trigger
                            render={
                              <AttachmentTrigger
                                aria-label={`Ver código QR de ${name}`}
                              />
                            }
                          />
                        )}
                      </Attachment>
                      <Content
                        className={isDesktop ? undefined : "min-h-[75dvh]"}
                        {...(isDesktop ? { showCloseButton: false } : {})}
                      >
                        <Close
                          render={
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              className="absolute top-3 right-3"
                            />
                          }
                        >
                          <XIcon />
                          <span className="sr-only">Cerrar</span>
                        </Close>
                        <Header>
                          <Title title={name} className="truncate">
                            {truncateFileName(name, 30)}
                          </Title>
                          <Description>
                            {details} ·{" "}
                            {record.kind === "pdf" ? "Subido" : "Creado"} el{" "}
                            {formatDate(record.createdAt)}
                          </Description>
                        </Header>
                        <div
                          className={cn(
                            "flex flex-col items-center gap-2",
                            isDesktop ? "py-2" : "flex-1 justify-center py-6"
                          )}
                        >
                          <QrImage
                            src={record.qrPath}
                            alt={`Código QR de ${name}`}
                          />
                        </div>
                        <div className="flex flex-col gap-1.5 px-4 pb-4">
                          <span className="text-xs font-medium text-muted-foreground">
                            Enlace
                          </span>
                          <div className="flex items-center gap-1 rounded-lg border border-input bg-muted/40 py-1.5 pr-1.5 pl-3">
                            <span className="flex-1 truncate text-xs text-muted-foreground">
                              {recordLink(record)}
                            </span>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label="Compartir enlace"
                              onClick={() =>
                                void shareRecordUrl(recordLink(record), name)
                              }
                            >
                              <LinkIcon />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              aria-label="Compartir imagen del QR"
                              onClick={() => void shareRecordQrImage(record)}
                            >
                              <QrCodeIcon />
                            </Button>
                          </div>
                        </div>
                        <Footer className={isDesktop ? undefined : "pb-6"}>
                          <a
                            href={
                              record.kind === "pdf"
                                ? record.pdfPath
                                : record.url
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className={buttonVariants()}
                          >
                            {record.kind === "pdf"
                              ? "Abrir PDF"
                              : "Abrir enlace"}
                          </a>
                        </Footer>
                      </Content>
                    </Root>
                  )
                })}
              </div>
            </ScrollArea>
          )}
        </CardContent>
        <CardFooter className="shrink-0 justify-between">
          {!isLoadingList && !listError ? (
            <span className="text-sm text-muted-foreground">
              {records.length}{" "}
              {records.length === 1 ? "código QR" : "códigos QR"}
            </span>
          ) : (
            <span />
          )}
          <a
            href="mailto:stevealvaradopaez@gmail.com?subject=Ayuda%20con%20GeneraQR"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <CircleHelpIcon className="size-4" />
            Ayuda
          </a>
        </CardFooter>
      </Card>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="rounded-full bg-destructive/10 dark:bg-destructive/10">
              <CircleAlertIcon className="size-5 text-destructive" />
            </AlertDialogMedia>
            <AlertDialogTitle>
              {deleteTarget?.kind === "url"
                ? "¿Eliminar este enlace?"
                : "¿Eliminar este PDF?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminará{" "}
              <span className="font-medium text-foreground">
                &quot;{deleteTarget ? recordName(deleteTarget) : ""}&quot;
              </span>{" "}
              junto con su código QR de forma permanente. Esta acción no se
              puede deshacer.
              {deleteTarget?.kind === "url"
                ? " Los QR que ya hayas impreso o compartido seguirán abriendo el enlace."
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (deleteTarget) void handleDelete(deleteTarget)
                setDeleteTarget(null)
              }}
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogMedia className="rounded-full bg-destructive/10 dark:bg-destructive/10">
              <CircleAlertIcon className="size-5 text-destructive" />
            </AlertDialogMedia>
            <AlertDialogTitle>
              ¿Eliminar {selectedIds.size}{" "}
              {selectedIds.size === 1 ? "código QR" : "códigos QR"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Se{" "}
              {selectedIds.size === 1
                ? "eliminará el elemento seleccionado"
                : "eliminarán los elementos seleccionados"}{" "}
              de forma permanente, con sus archivos. Esta acción no se puede
              deshacer. Los QR de enlaces ya impresos seguirán funcionando.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                void handleBulkDelete(Array.from(selectedIds))
                setBulkDeleteOpen(false)
              }}
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
