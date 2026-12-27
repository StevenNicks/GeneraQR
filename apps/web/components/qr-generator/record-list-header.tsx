"use client"

import { type Ref } from "react"

import { SearchIcon, Trash2Icon, XIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { CardTitle } from "@workspace/ui/components/card"
import { Input } from "@workspace/ui/components/input"

import { FadeArc } from "@/components/fade-arc"

export function RecordListHeader({
  selectedCount,
  isBulkDeleting,
  onCancelSelection,
  onRequestBulkDelete,
  searchQuery,
  onSearchQueryChange,
  searchInputRef,
}: {
  selectedCount: number
  isBulkDeleting: boolean
  onCancelSelection: () => void
  onRequestBulkDelete: () => void
  searchQuery: string
  onSearchQueryChange: (value: string) => void
  searchInputRef: Ref<HTMLInputElement>
}) {
  if (selectedCount > 0) {
    return (
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Cancelar selección"
            disabled={isBulkDeleting}
            onClick={onCancelSelection}
          >
            <XIcon />
          </Button>
          <CardTitle>
            {selectedCount}{" "}
            {selectedCount === 1 ? "seleccionado" : "seleccionados"}
          </CardTitle>
        </div>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          disabled={isBulkDeleting}
          onClick={onRequestBulkDelete}
        >
          {isBulkDeleting ? <FadeArc /> : <Trash2Icon />}
          Eliminar
        </Button>
      </div>
    )
  }

  return (
    <div className="flex h-7 items-center gap-2">
      <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
      <Input
        ref={searchInputRef}
        type="text"
        value={searchQuery}
        onChange={(event) => onSearchQueryChange(event.target.value)}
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
          onClick={() => onSearchQueryChange("")}
        >
          <XIcon />
        </Button>
      ) : (
        <kbd className="hidden shrink-0 items-center gap-0.5 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-flex">
          ⌘F
        </kbd>
      )}
    </div>
  )
}
