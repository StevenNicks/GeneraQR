"use client"

import { useRef, useState } from "react"

import { QrCodeIcon } from "lucide-react"
import { PDF } from "@react-symbols/icons/files"

import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { cn } from "@workspace/ui/lib/utils"

import { PendingUploadsList } from "@/components/qr-generator/pending-uploads-list"
import type { PendingUpload } from "@/lib/qr/types"

export function UploadDropzone({
  pendingUploads,
  onFilesSelected,
  onRetry,
  onRemove,
}: {
  pendingUploads: PendingUpload[]
  onFilesSelected: (fileList: FileList | null) => void
  onRetry: (upload: PendingUpload) => void
  onRemove: (upload: PendingUpload) => void
}) {
  const [isDraggingOver, setIsDraggingOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  return (
    <Card className="shrink-0">
      <CardHeader>
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
            <QrCodeIcon className="size-5" />
          </div>
          <div>
            <CardTitle className="text-xl sm:text-2xl">GeneraQR</CardTitle>
            <CardDescription>
              Solo PDF, hasta 25MB cada uno y puedes elegir varios a la vez.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div
          onDragOver={(event) => {
            event.preventDefault()
            setIsDraggingOver(true)
          }}
          onDragLeave={() => setIsDraggingOver(false)}
          onDrop={(event) => {
            event.preventDefault()
            setIsDraggingOver(false)
            onFilesSelected(event.dataTransfer.files)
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
              <EmptyTitle>Elige tus archivos o arrástralos aquí</EmptyTitle>
            </EmptyHeader>
            <EmptyContent>
              <Button type="button" onClick={() => fileInputRef.current?.click()}>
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
              onFilesSelected(event.target.files)
              event.target.value = ""
            }}
          />
        </div>

        <PendingUploadsList
          pendingUploads={pendingUploads}
          onRetry={onRetry}
          onRemove={onRemove}
        />
      </CardContent>
    </Card>
  )
}
