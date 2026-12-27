import {
  useState,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from "react"
import { toast } from "sonner"

import { createUrlRecord } from "@/lib/qr/api"
import type { QrRecord } from "@/lib/qr/types"
import { normalizeUrl } from "@/lib/url"

export function useUrlForm(setRecords: Dispatch<SetStateAction<QrRecord[]>>) {
  const [value, setValue] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)

  function change(next: string) {
    setValue(next)
    setError(null)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const url = normalizeUrl(value)
    if (!url) {
      setError("Escribe una URL válida, por ejemplo ejemplo.com.")
      return
    }

    setError(null)
    setIsCreating(true)
    try {
      const record = await createUrlRecord(url)
      setRecords((prev) => [record, ...prev])
      setValue("")
      toast.success("Código QR generado")
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo generar el código QR."
      )
    } finally {
      setIsCreating(false)
    }
  }

  return { value, error, isCreating, change, submit }
}
