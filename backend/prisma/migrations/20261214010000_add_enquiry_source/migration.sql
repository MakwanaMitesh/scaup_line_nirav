-- CreateEnum
CREATE TYPE "EnquirySource" AS ENUM ('CATEGORY_FORM', 'CONTACT_FORM');

-- AlterTable
ALTER TABLE "Enquiry" ADD COLUMN     "source" "EnquirySource" NOT NULL DEFAULT 'CATEGORY_FORM';

-- CreateIndex
CREATE INDEX "Enquiry_source_idx" ON "Enquiry"("source");

