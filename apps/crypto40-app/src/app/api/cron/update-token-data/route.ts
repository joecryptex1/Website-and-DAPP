import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { createPublicClient, http } from "viem";
import { arbitrumSepolia } from "viem/chains";
import { MockPriceOracleABI } from "../../../../lib/abis";

const prisma = new PrismaClient();

const publicClient = createPublicClient({
  chain: arbitrumSepolia,
  transport: http(),
});

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    if (process.env.NODE_ENV === "production" && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const oracleAddress = process.env.NEXT_PUBLIC_CRYPTO40_PRICE_ORACLE_ADDRESS as `0x${string}`;
    const tokenAddress = process.env.NEXT_PUBLIC_CRYPTO40_ADDRESS as `0x${string}`;

    if (!oracleAddress || !tokenAddress) {
      console.error("Missing required environment variables");
      return NextResponse.json({ error: "Missing oracle or token address configuration" }, { status: 500 });
    }

    console.log("Fetching oracle data for cron job...");

    //Fetch price data from oracle
    const [priceData, decimalsData] = await Promise.all([
      publicClient.readContract({
        address: oracleAddress,
        abi: MockPriceOracleABI,
        functionName: "getLatestRoundData",
      }),
      publicClient.readContract({
        address: oracleAddress,
        abi: MockPriceOracleABI,
        functionName: "decimals",
      }),
    ]);

    const price = Number(priceData);
    const decimals = Number(decimalsData);
    const formattedPrice = price / Math.pow(10, decimals);

    console.log(`Fetched oracle data: price=${formattedPrice}, decimals=${decimals}`);

    const newTokenData = await prisma.indexTokenData.create({
      data: {
        decimals,
        oraclePrice: price.toString(),
        oracleAddress: oracleAddress.toLowerCase(),
        date: new Date(),
        tokenAddress: tokenAddress.toLowerCase(),
      },
    });

    console.log("Successfully stored token data:", newTokenData.id);

    return NextResponse.json({
      success: true,
      data: {
        id: newTokenData.id,
        formattedPrice,
        decimals,
        oracleAddress,
        tokenAddress,
        timestamp: newTokenData.date,
      },
    });
  } catch (error) {
    console.error("Cron job failed:", error);
    return NextResponse.json(
      { error: "Failed to update token data", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    );
  } finally {
    await prisma.$disconnect();
  }
}

export async function GET() {
  return NextResponse.json({
    message: "Token data update cron job endpoint",
    usage: "This endpoint is called by Vercel cron jobs to update token data daily at 5am",
  });
}
