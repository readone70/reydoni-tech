-- Unpublished admin edits, and when the live content was last published
ALTER TABLE "SiteContent" ADD COLUMN "draft" JSONB,
ADD COLUMN "publishedAt" TIMESTAMP(3);
