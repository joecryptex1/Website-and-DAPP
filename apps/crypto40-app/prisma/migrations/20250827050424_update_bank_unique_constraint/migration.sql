-- DropIndex
DROP INDEX "public"."bank_user_address_key";

-- CreateIndex
CREATE UNIQUE INDEX "bank_user_address_token_address_key" ON "public"."bank"("user_address", "token_address");
