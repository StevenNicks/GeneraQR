"use client"

import { QrCodeIcon } from "lucide-react"

import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"

import { FadeArc } from "@/components/fade-arc"
import type { useUrlForm } from "@/hooks/use-url-form"
import { MAX_URL_LENGTH } from "@/lib/url"

export function UrlForm({
  value,
  error,
  isCreating,
  change,
  submit,
}: ReturnType<typeof useUrlForm>) {
  return (
    <form
      noValidate
      onSubmit={(event) => void submit(event)}
      className="flex flex-col gap-2"
    >
      <div className="flex gap-2">
        <Input
          type="url"
          inputMode="url"
          autoComplete="url"
          value={value}
          maxLength={MAX_URL_LENGTH}
          disabled={isCreating}
          onChange={(event) => change(event.target.value)}
          placeholder="https://ejemplo.com"
          aria-label="Dirección web"
          aria-invalid={error !== null}
          aria-describedby="url-help"
          className="flex-1"
        />
        <Button type="submit" disabled={isCreating || !value.trim()}>
          {isCreating ? <FadeArc /> : <QrCodeIcon />}
          Generar
        </Button>
      </div>
      <p
        id="url-help"
        role={error ? "alert" : undefined}
        className={cn(
          "text-xs",
          error ? "text-destructive" : "text-muted-foreground"
        )}
      >
        {error ?? "El QR lleva directamente a esta dirección."}
      </p>
    </form>
  )
}
