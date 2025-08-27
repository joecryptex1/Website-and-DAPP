import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../lib/db";
import { Prisma } from "@prisma/client";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userAddress } = body;

    if (!userAddress) {
      return NextResponse.json({ error: "userAddress is required" }, { status: 400 });
    }

    const tokenAddress = process.env.NEXT_PUBLIC_CRYPTO40_ADDRESS;
    if (!tokenAddress) {
      return NextResponse.json({ error: "CRYPTO40_ADDRESS not configured" }, { status: 500 });
    }

    const bankRecord = await prisma.bank.upsert({
      where: {
        userAddress: userAddress.toLowerCase(),
      },
      update: {
        updatedAt: new Date(),
      },
      create: {
        userAddress: userAddress.toLowerCase(),
        holdings: new Prisma.Decimal("0"),
        tokenAddress: tokenAddress.toLowerCase(),
      },
    });

    return NextResponse.json(bankRecord);
  } catch (error) {
    console.error("Error creating/updating bank record:", error);
    return NextResponse.json({ error: "Failed to process bank record" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userAddress = searchParams.get("userAddress");

    if (userAddress) {
      const bankRecord = await prisma.bank.findUnique({
        where: { userAddress: userAddress.toLowerCase() },
      });

      if (!bankRecord) {
        return NextResponse.json({ error: "Bank record not found" }, { status: 404 });
      }

      return NextResponse.json(bankRecord);
    }

    // Return all bank records if no address specified (admin/debug use)
    const bankRecords = await prisma.bank.findMany({
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(bankRecords);
  } catch (error) {
    console.error("Error fetching bank records:", error);
    return NextResponse.json({ error: "Failed to fetch bank records" }, { status: 500 });
  }
}
