"use client"

import { LinkIcon, QrCodeIcon, XIcon } from "lucide-react"

import { Button, buttonVariants } from "@workspace/ui/components/button"
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import {
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@workspace/ui/components/drawer"
import { cn } from "@workspace/ui/lib/utils"

import { QrImage } from "@/components/qr-generator/qr-image"
import { formatDate, truncateFileName } from "@/lib/qr/format"
import { recordDetails, recordLink, recordName } from "@/lib/qr/record"
import { shareRecordQrImage, shareRecordUrl } from "@/lib/qr/share"
import type { QrRecord } from "@/lib/qr/types"

// The QR itself, with its link and share actions. Rendered inside the row's
// Dialog (desktop) or Drawer (phone).
export function RecordDetails({
  record,
  isDesktop,
}: {
  record: QrRecord
  isDesktop: boolean
}) {
  const Content = isDesktop ? DialogContent : DrawerContent
  const Header = isDesktop ? DialogHeader : DrawerHeader
  const Title = isDesktop ? DialogTitle : DrawerTitle
  const Description = isDesktop ? DialogDescription : DrawerDescription
  const Footer = isDesktop ? DialogFooter : DrawerFooter
  const Close = isDesktop ? DialogClose : DrawerClose
  const name = recordName(record)
  const details = recordDetails(record)

  return (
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
          {details} · {record.kind === "pdf" ? "Subido" : "Creado"} el{" "}
          {formatDate(record.createdAt)}
        </Description>
      </Header>
      <div
        className={cn(
          "flex flex-col items-center gap-2",
          isDesktop ? "py-2" : "flex-1 justify-center py-6"
        )}
      >
        <QrImage src={record.qrPath} alt={`Código QR de ${name}`} />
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
            onClick={() => void shareRecordUrl(recordLink(record), name)}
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
          href={record.kind === "pdf" ? record.pdfPath : record.url}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants()}
        >
          {record.kind === "pdf" ? "Abrir PDF" : "Abrir enlace"}
        </a>
      </Footer>
    </Content>
  )
}
