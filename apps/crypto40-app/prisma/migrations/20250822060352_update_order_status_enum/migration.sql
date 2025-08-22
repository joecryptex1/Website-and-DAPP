BEGIN;
CREATE TYPE "public"."OrderStatus_new" AS ENUM ('OPEN', 'FILLING', 'FILLED', 'CANCELLED', 'COMPLETED', 'EXPIRED');
ALTER TABLE "public"."order" ALTER COLUMN "status" TYPE "public"."OrderStatus_new" USING ("status"::text::"public"."OrderStatus_new");
ALTER TYPE "public"."OrderStatus" RENAME TO "OrderStatus_old";
ALTER TYPE "public"."OrderStatus_new" RENAME TO "OrderStatus";
DROP TYPE "public"."OrderStatus_old";
COMMIT;
