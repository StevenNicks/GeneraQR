"use client"

import { useRef, useState } from "react"

import { PDF } from "@react-symbols/icons/files"

import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { cn } from "@workspace/ui/lib/utils"

export function UploadDropzone({
  onFilesSelected,
}: {
  onFilesSelected: (fileList: FileList | null) => void
}) {
  const [isDraggingOver, setIsDraggingOver] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault()
        setIsDraggingOver(true)
      }}
      onDragLeave={() => setIsDraggingOver(false)}
      onDrop={(event) => {
        event.preventDefault()
        setIsDraggingOver(false)
        onFilesSelected(event.dataTransfer.files)
      }}
    >
      <Empty
        className={cn(
          "gap-3 border border-dashed py-4 transition-colors",
          isDraggingOver &&
            "border-green-600 bg-green-600/5 dark:border-green-400 dark:bg-green-400/5"
        )}
      >
        <EmptyHeader className="gap-1.5">
          <EmptyMedia>
            <PDF className="size-8" />
          </EmptyMedia>
          <EmptyTitle>Elige tus archivos o arrástralos aquí</EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Button type="button" onClick={() => fileInputRef.current?.click()}>
            Buscar archivos
          </Button>
        </EmptyContent>
      </Empty>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          onFilesSelected(event.target.files)
          event.target.value = ""
        }}
      />
    </div>
  )
}
