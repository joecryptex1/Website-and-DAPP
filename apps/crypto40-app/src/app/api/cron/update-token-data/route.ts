import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { createPublicClient, http } from "viem";
import { arbitrumSepolia } from "viem/chains";
import { MockPriceOracleABI } from "../../../../lib/abis";

interface PriceOracleData {
  price: bigint;
  decimals: number;
  formattedPrice: number;
}

const prisma = new PrismaClient();

const publicClient = createPublicClient({
  chain: arbitrumSepolia,
  transport: http(),
});

async function fetchOracleData(oracleAddress: `0x${string}`): Promise<PriceOracleData> {
  const [priceData] = await Promise.all([
    publicClient.readContract({
      address: oracleAddress,
      abi: MockPriceOracleABI,
      functionName: "getLatestRoundData",
    }),
  ]);
  //const priceData = 2500000000n;

  const price = priceData as bigint;
  const decimals = 8;
  const formattedPrice = Number(price) / Math.pow(10, decimals);

  return {
    price,
    decimals,
    formattedPrice,
  };
}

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

    // Fetch oracle data with retries
    let oracleData: PriceOracleData;
    try {
      oracleData = await fetchOracleData(oracleAddress);
    } catch (error) {
      console.error("Failed to fetch oracle data:", error);
      return NextResponse.json(
        { error: "Failed to fetch oracle data", details: error instanceof Error ? error.message : "Unknown error" },
        { status: 500 },
      );
    }

    console.log(`Fetched oracle data: price=${oracleData.formattedPrice}, decimals=${oracleData.decimals}`);

    const newTokenData = await prisma.indexTokenData.create({
      data: {
        decimals: oracleData.decimals,
        oraclePrice: oracleData.price.toString(),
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
        formattedPrice: oracleData.formattedPrice,
        decimals: oracleData.decimals,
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
