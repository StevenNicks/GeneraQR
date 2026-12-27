"use client"

import type { Dispatch, SetStateAction } from "react"

import { GlobeIcon } from "lucide-react"
import { PDF } from "@react-symbols/icons/files"

import { Card, CardContent } from "@workspace/ui/components/card"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"

import { AppHeader } from "@/components/qr-generator/app-header"
import { PendingUploadsList } from "@/components/qr-generator/pending-uploads-list"
import { UploadDropzone } from "@/components/qr-generator/upload-dropzone"
import { UrlForm } from "@/components/qr-generator/url-form"
import { usePendingUploads } from "@/hooks/use-pending-uploads"
import { useUrlForm } from "@/hooks/use-url-form"
import type { QrRecord } from "@/lib/qr/types"

// The top card: one tab per kind of QR code. Add new kinds here.
export function CreateCard({
  setRecords,
}: {
  setRecords: Dispatch<SetStateAction<QrRecord[]>>
}) {
  const {
    pendingUploads,
    handleFilesSelected,
    retryUpload,
    removePendingUpload,
  } = usePendingUploads(setRecords)
  const urlForm = useUrlForm(setRecords)

  return (
    <Card className="shrink-0">
      <AppHeader />
      <CardContent>
        <Tabs defaultValue="pdf">
          <TabsList>
            <TabsTrigger value="pdf">
              <PDF />
              PDF
            </TabsTrigger>
            <TabsTrigger value="url">
              <GlobeIcon />
              URL
            </TabsTrigger>
          </TabsList>
          <TabsContent value="pdf" className="flex flex-col gap-3">
            <UploadDropzone onFilesSelected={handleFilesSelected} />
            <PendingUploadsList
              pendingUploads={pendingUploads}
              onRetry={retryUpload}
              onRemove={removePendingUpload}
            />
          </TabsContent>
          <TabsContent value="url">
            <UrlForm {...urlForm} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
