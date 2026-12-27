import { prisma } from "@/lib/prisma"

export type UrlRecord = {
  id: string
  url: string
  qrPath: string
  createdAt: string
}

function toUrlRecord(row: {
  id: string
  url: string
  qrPath: string
  createdAt: Date
}): UrlRecord {
  return { ...row, createdAt: row.createdAt.toISOString() }
}

export async function readUrlRecords(): Promise<UrlRecord[]> {
  const rows = await prisma.urlRecord.findMany({
    orderBy: { createdAt: "desc" },
  })
  return rows.map(toUrlRecord)
}

export async function createUrlRecord(
  data: Pick<UrlRecord, "url" | "qrPath">
): Promise<UrlRecord> {
  const row = await prisma.urlRecord.create({ data })
  return toUrlRecord(row)
}

export async function removeUrlRecord(id: string): Promise<UrlRecord | null> {
  try {
    const row = await prisma.urlRecord.delete({ where: { id } })
    return toUrlRecord(row)
  } catch {
    return null
  }
}
