ALTER TABLE "public"."order" DROP COLUMN "amount_received",
ADD COLUMN     "token_received" TEXT NOT NULL,
ADD COLUMN     "token_received_address" TEXT NOT NULL,
ADD COLUMN     "token_received_amount" DECIMAL(36,18) NOT NULL;
