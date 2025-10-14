import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const tokenAddress = searchParams.get("tokenAddress");

    if (!tokenAddress) {
      return NextResponse.json({ error: "tokenAddress parameter is required" }, { status: 400 });
    }
    const latestTokenData = await prisma.indexTokenData.findFirst({
      where: {
        tokenAddress: tokenAddress.toLowerCase(),
      },
      orderBy: {
        date: "desc",
      },
    });

    if (!latestTokenData) {
      return NextResponse.json({ error: "No token data found for the specified address" }, { status: 404 });
    }

    return NextResponse.json({
      id: latestTokenData.id,
      decimals: latestTokenData.decimals,
      oraclePrice: Number(latestTokenData.oraclePrice),
      oracleAddress: latestTokenData.oracleAddress,
      date: latestTokenData.date,
      tokenAddress: latestTokenData.tokenAddress,
    });
  } catch (error) {
    console.error("Error fetching token data:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  } finally {
    await prisma.$disconnect();
  }
}
