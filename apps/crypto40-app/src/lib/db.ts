import { PrismaClient, Prisma } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export type { Prisma };
export type Order = Prisma.OrderGetPayload<{}>;
export type Bank = Prisma.BankGetPayload<{}>;
export type IndexTokenData = Prisma.IndexTokenDataGetPayload<{}>;

export enum OrderStatus {
  SUBMITTED = "SUBMITTED",
  IN_PROCESS = "IN_PROCESS",
  COMPLETED = "COMPLETED",
}

export enum OrderType {
  ISSUE = "ISSUE",
  REDEEM = "REDEEM",
}
