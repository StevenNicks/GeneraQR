import { useEffect, useState } from "react"
import { toast } from "sonner"

import { truncateFileName } from "@/lib/qr/format"
import type { PdfRecord } from "@/lib/qr/types"

export function usePdfRecords() {
  const [records, setRecords] = useState<PdfRecord[]>([])
  const [isLoadingList, setIsLoadingList] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    fetch("/api/pdfs")
      .then((res) => res.json())
      .then((data: PdfRecord[]) => setRecords(data))
      .catch(() =>
        setListError("No se pudo cargar la lista de PDFs guardados.")
      )
      .finally(() => setIsLoadingList(false))
  }, [])

  async function handleDelete(record: PdfRecord) {
    setDeletingIds((prev) => new Set(prev).add(record.id))
    try {
      const res = await fetch(`/api/pdfs/${record.id}`, { method: "DELETE" })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error ?? "No se pudo eliminar el PDF.")
      }
      setRecords((prev) => prev.filter((r) => r.id !== record.id))
      toast(`"${truncateFileName(record.originalName, 40)}" se eliminó`)
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "No se pudo eliminar el PDF."
      )
    } finally {
      setDeletingIds((prev) => {
        const next = new Set(prev)
        next.delete(record.id)
        return next
      })
    }
  }

  async function handleBulkDelete(ids: string[]) {
    setDeletingIds((prev) => {
      const next = new Set(prev)
      ids.forEach((id) => next.add(id))
      return next
    })

    const results = await Promise.allSettled(
      ids.map((id) => fetch(`/api/pdfs/${id}`, { method: "DELETE" }))
    )

    const deletedIds = ids.filter((_, index) => {
      const result = results[index]
      return result?.status === "fulfilled" && result.value.ok
    })
    const failedCount = ids.length - deletedIds.length

    setRecords((prev) => prev.filter((r) => !deletedIds.includes(r.id)))
    setDeletingIds((prev) => {
      const next = new Set(prev)
      ids.forEach((id) => next.delete(id))
      return next
    })

    if (deletedIds.length > 0) {
      toast(
        deletedIds.length === 1
          ? "1 PDF se eliminó"
          : `${deletedIds.length} PDFs se eliminaron`
      )
    }
    if (failedCount > 0) {
      toast.error(
        failedCount === 1
          ? "No se pudo eliminar 1 PDF."
          : `No se pudieron eliminar ${failedCount} PDFs.`
      )
    }

    return { deletedIds, failedCount }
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
