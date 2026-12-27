"use client"

import { FileWarningIcon, RefreshCwIcon, XIcon } from "lucide-react"

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@workspace/ui/components/attachment"
import { ScrollArea } from "@workspace/ui/components/scroll-area"

import { FadeArc } from "@/components/fade-arc"
import { formatSize, truncateFileName } from "@/lib/qr/format"
import type { PendingUpload } from "@/lib/qr/types"

export function PendingUploadsList({
  pendingUploads,
  onRetry,
  onRemove,
}: {
  pendingUploads: PendingUpload[]
  onRetry: (upload: PendingUpload) => void
  onRemove: (upload: PendingUpload) => void
}) {
  if (pendingUploads.length === 0) return null

  return (
    <ScrollArea className="-mr-3 max-h-[62px] pr-3">
      <div className="flex flex-col gap-4 p-0.5">
        {pendingUploads.map((upload) => (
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
                      onClick={() => onRetry(upload)}
                    >
                      <RefreshCwIcon />
                    </AttachmentAction>
                  ) : null}
                  <AttachmentAction
                    type="button"
                    aria-label={`Quitar ${upload.file.name}`}
                    onClick={() => onRemove(upload)}
                  >
                    <XIcon />
                  </AttachmentAction>
                </>
              )}
            </AttachmentActions>
          </Attachment>
        ))}
      </div>
    </ScrollArea>
  )
}
