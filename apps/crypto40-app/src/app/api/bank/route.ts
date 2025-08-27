import { NextResponse } from "next/server";
import { prisma } from "../../../lib/db";
import { SupportedTokens, TokenMetadata } from "../../../constants/tokens";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userAddress } = body;

    if (!userAddress) {
      return NextResponse.json({ error: "userAddress is required" }, { status: 400 });
    }

    // Create/update bank records for each supported token
    const bankRecords = await Promise.all(
      Object.values(SupportedTokens).map(async (token) => {
        const tokenAddress = TokenMetadata[token].address;
        const lowerUserAddress = userAddress.toLowerCase();
        const lowerTokenAddress = tokenAddress.toLowerCase();

        // First try to find an existing record
        const existingRecord = await prisma.bank.findFirst({
          where: {
            userAddress: lowerUserAddress,
            tokenAddress: lowerTokenAddress,
          },
        });

        if (existingRecord) {
          return prisma.bank.update({
            where: {
              id: existingRecord.id,
            },
            data: {
              updatedAt: new Date(),
            },
          });
        } else {
          return prisma.bank.create({
            data: {
              userAddress: lowerUserAddress,
              tokenAddress: lowerTokenAddress,
              holdings: "0",
            },
          });
        }
      }),
    );

    const transformedBalances = bankRecords.map((bank) => ({
      tokenAddress: bank.tokenAddress,
      balance: bank.holdings.toString(),
      allowance: "115792089237316195423570985008687907853269984665640564039457584007913129639935", // Max uint256
    }));

    return NextResponse.json({ balances: transformedBalances });
  } catch (error) {
    console.error("Error creating/updating bank records:", error);
    return NextResponse.json({ error: "Failed to create/update bank records" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const address = searchParams.get("address");

    if (!address) {
      return NextResponse.json({ error: "Address is required" }, { status: 400 });
    }

    // Get all balances for the user
    const balances = await prisma.bank.findMany({
      where: {
        userAddress: address.toLowerCase(),
      },
      select: {
        id: true,
        userAddress: true,
        tokenAddress: true,
        holdings: true,
      },
    });

    const transformedBalances = balances.map((bank) => ({
      tokenAddress: bank.tokenAddress,
      balance: bank.holdings.toString(),
      // For demo mode, we'll assume tokens are always approved
      allowance: "115792089237316195423570985008687907853269984665640564039457584007913129639935", // Max uint256
    }));

    return NextResponse.json({ balances: transformedBalances });
  } catch (error) {
    console.error("Error fetching bank data:", error);
    return NextResponse.json({ error: "Failed to fetch bank data" }, { status: 500 });
  }
}
