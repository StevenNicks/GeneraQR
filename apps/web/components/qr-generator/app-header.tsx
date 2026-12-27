import { QrCodeIcon } from "lucide-react"

import {
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"

export function AppHeader() {
  return (
    <CardHeader>
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
          <QrCodeIcon className="size-5" />
        </div>
        <div>
          <CardTitle className="text-xl sm:text-2xl">GeneraQR</CardTitle>
          <CardDescription>
            Genera códigos QR para tus PDF o para cualquier enlace.
          </CardDescription>
        </div>
      </div>
    </CardHeader>
  )
}
