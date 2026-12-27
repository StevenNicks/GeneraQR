"use client"

import { CheckIcon, GlobeIcon, XIcon } from "lucide-react"
import { PDF } from "@react-symbols/icons/files"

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
import { Dialog, DialogTrigger } from "@workspace/ui/components/dialog"
import { Drawer, DrawerTrigger } from "@workspace/ui/components/drawer"
import { cn } from "@workspace/ui/lib/utils"

import { FadeArc } from "@/components/fade-arc"
import { RecordDetails } from "@/components/qr-generator/record-details"
import { formatDate, truncateFileName } from "@/lib/qr/format"
import { recordDetails, recordName } from "@/lib/qr/record"
import type { QrRecord } from "@/lib/qr/types"

export function RecordRow({
  record,
  isDesktop,
  isSelected,
  isSelectionMode,
  isDeleting,
  onToggleSelected,
  onRequestDelete,
}: {
  record: QrRecord
  isDesktop: boolean
  isSelected: boolean
  isSelectionMode: boolean
  isDeleting: boolean
  onToggleSelected: (id: string) => void
  onRequestDelete: (record: QrRecord) => void
}) {
  // Bottom sheet on phones, centered dialog from tablet up.
  const Root = isDesktop ? Dialog : Drawer
  const Trigger = isDesktop ? DialogTrigger : DrawerTrigger
  const name = recordName(record)
  const details = recordDetails(record)

  return (
    <Root {...(!isDesktop ? { showSwipeHandle: true } : {})}>
      <Attachment
        state="done"
        className={cn("w-full", isSelected && "border-primary/50 bg-primary/5")}
      >
        <div className="relative z-20 shrink-0">
          <AttachmentMedia
            role="button"
            tabIndex={isDeleting ? -1 : 0}
            aria-pressed={isSelected}
            aria-label={
              isSelected ? `Deseleccionar ${name}` : `Seleccionar ${name}`
            }
            className={cn(
              "bg-secondary text-secondary-foreground transition-opacity",
              isDeleting ? "cursor-default" : "cursor-pointer",
              isSelected && !isDeleting && "opacity-50"
            )}
            onClick={(event) => {
              event.stopPropagation()
              if (!isDeleting) onToggleSelected(record.id)
            }}
            onKeyDown={(event) => {
              if (!isDeleting && (event.key === "Enter" || event.key === " ")) {
                event.preventDefault()
                onToggleSelected(record.id)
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
              disabled={isDeleting}
              onClick={() => onRequestDelete(record)}
            >
              {isDeleting ? <FadeArc /> : <XIcon />}
            </AttachmentAction>
          </AttachmentActions>
        ) : null}
        {isSelectionMode ? (
          <button
            type="button"
            disabled={isDeleting}
            className="absolute inset-0 z-10 outline-none disabled:pointer-events-none"
            aria-label={
              isSelected ? `Deseleccionar ${name}` : `Seleccionar ${name}`
            }
            onClick={() => onToggleSelected(record.id)}
          />
        ) : (
          <Trigger
            render={
              <AttachmentTrigger aria-label={`Ver código QR de ${name}`} />
            }
          />
        )}
      </Attachment>
      <RecordDetails record={record} isDesktop={isDesktop} />
    </Root>
  )
}
