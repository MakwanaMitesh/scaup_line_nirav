-- AlterEnum
ALTER TYPE "EnquirySource" ADD VALUE 'ADMIN';

-- AlterTable
ALTER TABLE "Quotation" ALTER COLUMN "enquiryId" DROP NOT NULL;

