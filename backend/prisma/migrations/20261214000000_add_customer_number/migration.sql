-- Customer code (SCL-0001): a running number per customer. Existing customers
-- are numbered in the order they first came in; new ones continue the sequence.
ALTER TABLE "Customer" ADD COLUMN "customerNumber" INTEGER;

WITH ordered AS (
  SELECT "id", ROW_NUMBER() OVER (ORDER BY "createdAt", "id") AS rn FROM "Customer"
)
UPDATE "Customer" c SET "customerNumber" = ordered.rn FROM ordered WHERE c."id" = ordered."id";

CREATE SEQUENCE "Customer_customerNumber_seq" AS INTEGER OWNED BY "Customer"."customerNumber";
SELECT setval('"Customer_customerNumber_seq"', COALESCE((SELECT MAX("customerNumber") FROM "Customer"), 0) + 1, false);

ALTER TABLE "Customer"
  ALTER COLUMN "customerNumber" SET DEFAULT nextval('"Customer_customerNumber_seq"'),
  ALTER COLUMN "customerNumber" SET NOT NULL;

CREATE UNIQUE INDEX "Customer_customerNumber_key" ON "Customer"("customerNumber");
