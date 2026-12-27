"use client"

import { SearchIcon } from "lucide-react"

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import { Skeleton } from "@workspace/ui/components/skeleton"

import { RecordRow } from "@/components/qr-generator/record-row"
import { StackedCardsIllustration } from "@/components/qr-generator/stacked-cards-illustration"
import type { QrRecord } from "@/lib/qr/types"

export function RecordList({
  isLoadingList,
  listError,
  records,
  filteredRecords,
  searchQuery,
  onClearSearch,
  isDesktop,
  selectedIds,
  deletingIds,
  onToggleSelected,
  onRequestDelete,
}: {
  isLoadingList: boolean
  listError: string | null
  records: QrRecord[]
  filteredRecords: QrRecord[]
  searchQuery: string
  onClearSearch: () => void
  isDesktop: boolean
  selectedIds: Set<string>
  deletingIds: Set<string>
  onToggleSelected: (id: string) => void
  onRequestDelete: (record: QrRecord) => void
}) {
  if (listError) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Ocurrió un problema</AlertTitle>
        <AlertDescription>{listError}</AlertDescription>
      </Alert>
    )
  }

  if (isLoadingList) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
      </div>
    )
  }

  if (records.length === 0) {
    return (
      <Empty className="py-12">
        <EmptyHeader>
          <EmptyMedia>
            <StackedCardsIllustration />
          </EmptyMedia>
          <EmptyTitle>Sin códigos QR por ahora</EmptyTitle>
          <EmptyDescription>
            Lo que generes arriba aparecerá aquí.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  if (filteredRecords.length === 0) {
    return (
      <Empty className="py-12">
        <EmptyHeader>
          <EmptyMedia>
            <SearchIcon className="size-10" />
          </EmptyMedia>
          <EmptyTitle>Sin resultados</EmptyTitle>
          <EmptyDescription>
            Ningún resultado coincide con &quot;{searchQuery.trim()}&quot;.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClearSearch}
          >
            Limpiar búsqueda
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  return (
    <ScrollArea className="-mr-3 min-h-0 flex-1 pr-3">
      <div className="flex flex-col gap-1 p-0.5">
        {filteredRecords.map((record) => (
          <RecordRow
            key={record.id}
            record={record}
            isDesktop={isDesktop}
            isSelected={selectedIds.has(record.id)}
            isSelectionMode={selectedIds.size > 0}
            isDeleting={deletingIds.has(record.id)}
            onToggleSelected={onToggleSelected}
            onRequestDelete={onRequestDelete}
          />
        ))}
      </div>
    </ScrollArea>
  )
}
