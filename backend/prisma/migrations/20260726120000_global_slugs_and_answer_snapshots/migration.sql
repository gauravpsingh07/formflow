-- Public form URLs resolve by slug alone, so disambiguate any historical
-- cross-owner duplicates before enforcing global uniqueness.
DO $$
DECLARE
  duplicate_form RECORD;
  candidate_slug TEXT;
  suffix_attempt INTEGER;
BEGIN
  FOR duplicate_form IN
    SELECT "id", "slug"
    FROM (
      SELECT
        "id",
        "slug",
        ROW_NUMBER() OVER (
          PARTITION BY "slug"
          ORDER BY "createdAt" ASC, "id" ASC
        ) AS duplicate_number
      FROM "Form"
    ) ranked_forms
    WHERE duplicate_number > 1
  LOOP
    suffix_attempt := 0;

    LOOP
      candidate_slug :=
        duplicate_form."slug"
        || '-'
        || SUBSTRING(
          MD5(duplicate_form."id" || ':' || suffix_attempt::TEXT),
          1,
          8
        );

      EXIT WHEN NOT EXISTS (
        SELECT 1
        FROM "Form"
        WHERE "slug" = candidate_slug
      );

      suffix_attempt := suffix_attempt + 1;
    END LOOP;

    UPDATE "Form"
    SET "slug" = candidate_slug
    WHERE "id" = duplicate_form."id";
  END LOOP;
END
$$;

DROP INDEX "Form_ownerId_slug_key";
CREATE UNIQUE INDEX "Form_slug_key" ON "Form"("slug");

-- Snapshot the field context on every answer so later edits or deletion do
-- not change the meaning of a historical submission.
ALTER TABLE "FormAnswer"
ADD COLUMN "fieldIdSnapshot" TEXT,
ADD COLUMN "fieldLabelSnapshot" TEXT,
ADD COLUMN "fieldTypeSnapshot" "FieldType",
ADD COLUMN "fieldOptionsSnapshot" JSONB,
ADD COLUMN "fieldOrderSnapshot" INTEGER,
ADD COLUMN "fieldRequiredSnapshot" BOOLEAN;

UPDATE "FormAnswer" AS answer
SET
  "fieldIdSnapshot" = field."id",
  "fieldLabelSnapshot" = field."label",
  "fieldTypeSnapshot" = field."type",
  "fieldOptionsSnapshot" = field."options",
  "fieldOrderSnapshot" = field."order",
  "fieldRequiredSnapshot" = field."required"
FROM "FormField" AS field
WHERE answer."fieldId" = field."id";

ALTER TABLE "FormAnswer"
ALTER COLUMN "fieldIdSnapshot" SET NOT NULL,
ALTER COLUMN "fieldLabelSnapshot" SET NOT NULL,
ALTER COLUMN "fieldTypeSnapshot" SET NOT NULL,
ALTER COLUMN "fieldOrderSnapshot" SET NOT NULL,
ALTER COLUMN "fieldRequiredSnapshot" SET NOT NULL,
ALTER COLUMN "fieldId" DROP NOT NULL;

ALTER TABLE "FormAnswer"
DROP CONSTRAINT "FormAnswer_fieldId_fkey";

ALTER TABLE "FormAnswer"
ADD CONSTRAINT "FormAnswer_fieldId_fkey"
FOREIGN KEY ("fieldId") REFERENCES "FormField"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
