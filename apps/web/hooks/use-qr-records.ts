import { useEffect, useState } from "react"
import { toast } from "sonner"

import { deleteRecord, fetchRecords } from "@/lib/qr/api"
import { truncateFileName } from "@/lib/qr/format"
import { recordName } from "@/lib/qr/record"
import type { QrRecord } from "@/lib/qr/types"

export function useQrRecords() {
  const [records, setRecords] = useState<QrRecord[]>([])
  const [isLoadingList, setIsLoadingList] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    fetchRecords()
      .then(setRecords)
      .catch(() => setListError("No se pudo cargar la lista de códigos QR."))
      .finally(() => setIsLoadingList(false))
  }, [])

  function setDeleting(ids: string[], deleting: boolean) {
    setDeletingIds((prev) => {
      const next = new Set(prev)
      ids.forEach((id) => (deleting ? next.add(id) : next.delete(id)))
      return next
    })
  }

  async function handleDelete(record: QrRecord) {
    setDeleting([record.id], true)
    try {
      await deleteRecord(record)
      setRecords((prev) => prev.filter((r) => r.id !== record.id))
      toast(`"${truncateFileName(recordName(record), 40)}" se eliminó`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo eliminar.")
    } finally {
      setDeleting([record.id], false)
    }
  }

  async function handleBulkDelete(ids: string[]) {
    setDeleting(ids, true)

    const targets = records.filter((record) => ids.includes(record.id))
    const results = await Promise.allSettled(targets.map(deleteRecord))
    const deletedIds = targets
      .filter((_, index) => results[index]?.status === "fulfilled")
      .map((record) => record.id)
    const failedCount = ids.length - deletedIds.length

    setRecords((prev) => prev.filter((r) => !deletedIds.includes(r.id)))
    setDeleting(ids, false)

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

  return {
    records,
    setRecords,
    isLoadingList,
    listError,
    deletingIds,
    handleDelete,
    handleBulkDelete,
  }
}
