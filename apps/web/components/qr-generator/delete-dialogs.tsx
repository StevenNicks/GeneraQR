"use client"

import { CircleAlertIcon } from "lucide-react"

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

import { recordName } from "@/lib/qr/record"
import type { QrRecord } from "@/lib/qr/types"

export function DeleteRecordDialog({
  target,
  onOpenChange,
  onConfirm,
}: {
  target: QrRecord | null
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}) {
  return (
    <AlertDialog open={target !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="rounded-full bg-destructive/10 dark:bg-destructive/10">
            <CircleAlertIcon className="size-5 text-destructive" />
          </AlertDialogMedia>
          <AlertDialogTitle>
            {target?.kind === "url"
              ? "¿Eliminar este enlace?"
              : "¿Eliminar este PDF?"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            Se eliminará{" "}
            <span className="font-medium text-foreground">
              &quot;{target ? recordName(target) : ""}&quot;
            </span>{" "}
            junto con su código QR de forma permanente. Esta acción no se puede
            deshacer.
            {target?.kind === "url"
              ? " Los QR que ya hayas impreso o compartido seguirán abriendo el enlace."
              : null}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm}>
            Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function BulkDeleteDialog({
  open,
  onOpenChange,
  count,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  count: number
  onConfirm: () => void
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="rounded-full bg-destructive/10 dark:bg-destructive/10">
            <CircleAlertIcon className="size-5 text-destructive" />
          </AlertDialogMedia>
          <AlertDialogTitle>
            ¿Eliminar {count} {count === 1 ? "código QR" : "códigos QR"}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Se{" "}
            {count === 1
              ? "eliminará el elemento seleccionado"
              : "eliminarán los elementos seleccionados"}{" "}
            de forma permanente, con sus archivos. Esta acción no se puede
            deshacer. Los QR de enlaces ya impresos seguirán funcionando.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm}>
            Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
