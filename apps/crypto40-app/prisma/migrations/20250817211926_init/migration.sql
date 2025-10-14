-- CreateEnum
CREATE TYPE "public"."OrderStatus" AS ENUM ('SUBMITTED', 'IN_PROCESS', 'COMPLETED');

-- CreateEnum
CREATE TYPE "public"."OrderType" AS ENUM ('ISSUE', 'REDEEM');

-- CreateTable
CREATE TABLE "public"."bank" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_address" TEXT NOT NULL,
    "holdings" DECIMAL(36,18) NOT NULL,
    "token_address" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bank_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."index_token_data" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "decimals" INTEGER NOT NULL,
    "oracle_price" DECIMAL(36,18) NOT NULL,
    "oracle_address" TEXT NOT NULL,
    "date" TIMESTAMP NOT NULL,
    "token_address" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "index_token_data_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."order" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "status" "public"."OrderStatus" NOT NULL,
    "price" DECIMAL(36,18) NOT NULL,
    "amount" DECIMAL(36,18) NOT NULL,
    "date" TIMESTAMP NOT NULL,
    "order_to" TEXT NOT NULL,
    "transaction_id" TEXT NOT NULL,
    "type" "public"."OrderType" NOT NULL,
    "market_maker" TEXT NOT NULL,
    "fee" DECIMAL(36,18) NOT NULL,
    "amount_received" DECIMAL(36,18) NOT NULL,
    "token_sent" TEXT NOT NULL,
    "token_sent_address" TEXT NOT NULL,
    "token_sent_amount" DECIMAL(36,18) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "order_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "bank_user_address_key" ON "public"."bank"("user_address");

-- CreateIndex
CREATE INDEX "bank_token_address_idx" ON "public"."bank"("token_address");

-- CreateIndex
CREATE INDEX "index_token_data_token_address_idx" ON "public"."index_token_data"("token_address");

-- CreateIndex
CREATE INDEX "index_token_data_date_idx" ON "public"."index_token_data"("date");

-- CreateIndex
CREATE UNIQUE INDEX "order_transaction_id_key" ON "public"."order"("transaction_id");

-- CreateIndex
CREATE INDEX "order_order_to_idx" ON "public"."order"("order_to");

-- CreateIndex
CREATE INDEX "order_date_idx" ON "public"."order"("date");

-- CreateIndex
CREATE INDEX "order_transaction_id_idx" ON "public"."order"("transaction_id");
