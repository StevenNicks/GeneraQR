"use client"

import { CheckIcon, LinkIcon, QrCodeIcon, XIcon } from "lucide-react"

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
import { Button, buttonVariants } from "@workspace/ui/components/button"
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
import { cn } from "@workspace/ui/lib/utils"

import { FadeArc } from "@/components/fade-arc"
import { QrImage } from "@/components/qr-generator/qr-image"
import { formatDate, formatSize, truncateFileName } from "@/lib/qr/format"
import { shareRecordQrImage, shareRecordUrl } from "@/lib/qr/share"
import type { PdfRecord } from "@/lib/qr/types"

export function PdfRecordRow({
  record,
  isDesktop,
  isSelected,
  isSelectionMode,
  isDeleting,
  onToggleSelected,
  onRequestDelete,
}: {
  record: PdfRecord
  isDesktop: boolean
  isSelected: boolean
  isSelectionMode: boolean
  isDeleting: boolean
  onToggleSelected: (id: string) => void
  onRequestDelete: (record: PdfRecord) => void
}) {
  // Bottom sheet on phones, centered dialog from tablet up — same content
  // either way, just a different shell.
  const Root = isDesktop ? Dialog : Drawer
  const Trigger = isDesktop ? DialogTrigger : DrawerTrigger
  const Content = isDesktop ? DialogContent : DrawerContent
  const Header = isDesktop ? DialogHeader : DrawerHeader
  const Title = isDesktop ? DialogTitle : DrawerTitle
  const Description = isDesktop ? DialogDescription : DrawerDescription
  const Footer = isDesktop ? DialogFooter : DrawerFooter
  const Close = isDesktop ? DialogClose : DrawerClose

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
              isSelected
                ? `Deseleccionar ${record.originalName}`
                : `Seleccionar ${record.originalName}`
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
            <PDF className="size-5" />
          </AttachmentMedia>
          {isSelected ? (
            <span className="pointer-events-none absolute -right-1 -bottom-1 flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-card">
              <CheckIcon className="size-2.5" />
            </span>
          ) : null}
        </div>
        <AttachmentContent>
          <AttachmentTitle title={record.originalName}>
            {truncateFileName(record.originalName)}
          </AttachmentTitle>
          <div className="flex min-w-0 items-center gap-1.5">
            <AttachmentDescription className="flex-1 shrink-0 truncate">
              {formatSize(record.size)} · {formatDate(record.createdAt)}
            </AttachmentDescription>
          </div>
        </AttachmentContent>
        {!isSelectionMode ? (
          <AttachmentActions>
            <AttachmentAction
              type="button"
              aria-label={`Eliminar ${record.originalName}`}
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
              isSelected
                ? `Deseleccionar ${record.originalName}`
                : `Seleccionar ${record.originalName}`
            }
            onClick={() => onToggleSelected(record.id)}
          />
        ) : (
          <Trigger
            render={
              <AttachmentTrigger
                aria-label={`Ver código QR de ${record.originalName}`}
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
          <Title title={record.originalName} className="truncate">
            {truncateFileName(record.originalName, 30)}
          </Title>
          <Description>
            {formatSize(record.size)} · Subido el {formatDate(record.createdAt)}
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
            alt={`Código QR de ${record.originalName}`}
          />
        </div>
        <div className="flex flex-col gap-1.5 px-4 pb-4">
          <span className="text-xs font-medium text-muted-foreground">
            Enlace
          </span>
          <div className="flex items-center gap-1 rounded-lg border border-input bg-muted/40 py-1.5 pr-1.5 pl-3">
            <span className="flex-1 truncate text-xs text-muted-foreground">
              {`${window.location.origin}/r/${record.shortId}`}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Compartir enlace"
              onClick={() =>
                void shareRecordUrl(
                  `${window.location.origin}/r/${record.shortId}`,
                  record.originalName
                )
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
            href={record.pdfPath}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants()}
          >
            Abrir PDF
          </a>
        </Footer>
      </Content>
    </Root>
  )
}
