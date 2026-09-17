"use client"

import { useEffect, useRef, useState } from "react"

import { CircleHelpIcon } from "lucide-react"

import { Card, CardContent, CardFooter, CardHeader } from "@workspace/ui/components/card"

import { BulkDeleteDialog, DeleteRecordDialog } from "@/components/qr-generator/delete-dialogs"
import { PdfList } from "@/components/qr-generator/pdf-list"
import { PdfListHeader } from "@/components/qr-generator/pdf-list-header"
import { UploadDropzone } from "@/components/qr-generator/upload-dropzone"
import { usePdfRecords } from "@/hooks/use-pdf-records"
import { usePendingUploads } from "@/hooks/use-pending-uploads"
import { useMediaQuery } from "@/hooks/use-media-query"
import type { PdfRecord } from "@/lib/qr/types"

export function QrGenerator() {
  const {
    records,
    setRecords,
    isLoadingList,
    listError,
    deletingIds,
    handleDelete,
    handleBulkDelete,
  } = usePdfRecords()

  const { pendingUploads, handleFilesSelected, retryUpload, removePendingUpload } =
    usePendingUploads(setRecords)

  const [deleteTarget, setDeleteTarget] = useState<PdfRecord | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  // Bottom sheet on phones, centered dialog from tablet up — matches
  // Tailwind's own `sm` breakpoint so it lines up with the rest of the
  // page's responsive classes.
  const isDesktop = useMediaQuery("(min-width: 640px)")

  const searchInputRef = useRef<HTMLInputElement>(null)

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

  async function confirmBulkDelete() {
    const ids = Array.from(selectedIds)
    setBulkDeleteOpen(false)
    await handleBulkDelete(ids)
    setSelectedIds(new Set())
  }

  const isBulkDeleting = Array.from(selectedIds).some((id) => deletingIds.has(id))
  const filteredRecords = searchQuery.trim()
    ? records.filter((record) =>
        record.originalName.toLowerCase().includes(searchQuery.trim().toLowerCase())
      )
    : records

  return (
    <div className="mx-auto flex h-dvh w-full max-w-2xl flex-col gap-3 overflow-hidden p-4 sm:p-6">
      <UploadDropzone
        pendingUploads={pendingUploads}
        onFilesSelected={handleFilesSelected}
        onRetry={retryUpload}
        onRemove={removePendingUpload}
      />

      <Card className="min-h-0 py-0">
        <CardHeader className="shrink-0 border-b py-2 pb-2!">
          <PdfListHeader
            selectedCount={selectedIds.size}
            isBulkDeleting={isBulkDeleting}
            onCancelSelection={() => setSelectedIds(new Set())}
            onRequestBulkDelete={() => setBulkDeleteOpen(true)}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            searchInputRef={searchInputRef}
          />
        </CardHeader>
        <CardContent className="flex min-h-0 flex-1 flex-col">
          <PdfList
            isLoadingList={isLoadingList}
            listError={listError}
            records={records}
            filteredRecords={filteredRecords}
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery("")}
            isDesktop={isDesktop}
            selectedIds={selectedIds}
            deletingIds={deletingIds}
            onToggleSelected={toggleSelected}
            onRequestDelete={setDeleteTarget}
          />
        </CardContent>
        <CardFooter className="shrink-0 justify-between">
          {!isLoadingList && !listError ? (
            <span className="text-sm text-muted-foreground">
              {records.length} {records.length === 1 ? "PDF" : "PDFs"}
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

      <DeleteRecordDialog
        target={deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
        onConfirm={() => {
          if (deleteTarget) void handleDelete(deleteTarget)
          setDeleteTarget(null)
        }}
      />

      <BulkDeleteDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        count={selectedIds.size}
        onConfirm={() => void confirmBulkDelete()}
      />
    </div>
  )
}
