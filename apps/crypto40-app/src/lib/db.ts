import { PrismaClient, Prisma } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

// Re-export Prisma namespace and specific types we need
export type { Prisma };
export type Order = Prisma.OrderGetPayload<{}>;
export type Bank = Prisma.BankGetPayload<{}>;
export type IndexTokenData = Prisma.IndexTokenDataGetPayload<{}>;

// Define enum types explicitly since they're not available in Prisma namespace
export enum OrderStatus {
  SUBMITTED = "SUBMITTED",
  IN_PROCESS = "IN_PROCESS",
  COMPLETED = "COMPLETED",
}

export enum OrderType {
  ISSUE = "ISSUE",
  REDEEM = "REDEEM",
}
