-- CreateTable
CREATE TABLE "url_records" (
    "id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "qrPath" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "url_records_pkey" PRIMARY KEY ("id")
);

-- Same as pdf_records: keep Supabase's public PostgREST API locked out.
ALTER TABLE "public"."url_records" ENABLE ROW LEVEL SECURITY;
