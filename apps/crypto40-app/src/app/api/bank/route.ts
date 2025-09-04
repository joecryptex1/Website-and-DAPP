import { NextResponse } from "next/server";
import { prisma } from "../../../lib/db";
import { SupportedTokens, TokenMetadata, SupportedSetTokens, SetTokenMetadata } from "../../../constants/tokens";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userAddress } = body;

    if (!userAddress) {
      return NextResponse.json({ error: "userAddress is required" }, { status: 400 });
    }

    // Create/update bank records for each supported token and set token
    const allTokens = [
      ...Object.values(SupportedTokens).map((token) => ({
        type: "token" as const,
        key: token,
        address: TokenMetadata[token].address.toLowerCase(),
      })),
      ...Object.values(SupportedSetTokens).map((setToken) => ({
        type: "setToken" as const,
        key: setToken,
        address: SetTokenMetadata[setToken].token.toLowerCase(),
      })),
    ];

    const normalizedAddress = userAddress.toLowerCase();

    const bankRecords = await Promise.all(
      allTokens.map(async (tokenInfo) => {
        const existingRecord = await prisma.bank.findFirst({
          where: {
            userAddress: normalizedAddress,
            tokenAddress: tokenInfo.address,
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
              userAddress: normalizedAddress,
              tokenAddress: tokenInfo.address,
              holdings: "0",
            },
          });
        }
      }),
    );

    // On demo mode, allowance is max uint256
    const transformedBalances = bankRecords.map((bank) => ({
      tokenAddress: bank.tokenAddress,
      balance: bank.holdings.toString(),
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

    const normalizedAddress = address.toLowerCase();

    const balances = await prisma.bank.findMany({
      where: {
        userAddress: normalizedAddress,
      },
      select: {
        id: true,
        userAddress: true,
        tokenAddress: true,
        holdings: true,
      },
    });

    // On demo mode, allowance is max uint256
    const transformedBalances = balances.map((bank) => ({
      tokenAddress: bank.tokenAddress,
      balance: bank.holdings.toString(),
      allowance: "115792089237316195423570985008687907853269984665640564039457584007913129639935",
    }));

    return NextResponse.json({ balances: transformedBalances });
  } catch (error) {
    console.error("Error fetching bank data:", error);
    return NextResponse.json({ error: "Failed to fetch bank data" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { userAddress, amountToAdd, tokenReceived, tokenSentAmount, tokenSent } = body;

    if (!userAddress || !amountToAdd || !tokenReceived || !tokenSentAmount || !tokenSent) {
      return NextResponse.json(
        { error: "userAddress, amountToAdd, tokenReceived, tokenSentAmount, and tokenSent are required" },
        { status: 400 },
      );
    }

    const normalizedAddress = userAddress.toLowerCase();

    let receivedTokenAddress: string;
    let sentTokenAddress: string;

    if (tokenReceived.toLowerCase() === "crypto40") {
      receivedTokenAddress = SetTokenMetadata.crypto40.token.toLowerCase();
    } else if (tokenReceived.toLowerCase() === "usdc") {
      receivedTokenAddress = TokenMetadata.usdc.address.toLowerCase();
    } else {
      return NextResponse.json({ error: "Unsupported received token type" }, { status: 400 });
    }

    if (tokenSent.toLowerCase() === "crypto40") {
      sentTokenAddress = SetTokenMetadata.crypto40.token.toLowerCase();
    } else if (tokenSent.toLowerCase() === "usdc") {
      sentTokenAddress = TokenMetadata.usdc.address.toLowerCase();
    } else {
      return NextResponse.json({ error: "Unsupported sent token type" }, { status: 400 });
    }

    const existingReceivedTokenRecord = await prisma.bank.findFirst({
      where: {
        userAddress: normalizedAddress,
        tokenAddress: receivedTokenAddress,
      },
    });

    if (!existingReceivedTokenRecord) {
      await prisma.bank.create({
        data: {
          userAddress: normalizedAddress,
          tokenAddress: receivedTokenAddress,
          holdings: amountToAdd,
        },
      });
    } else {
      const currentHoldings = parseFloat(existingReceivedTokenRecord.holdings.toString());
      const amountToAddFloat = parseFloat(amountToAdd);
      const newHoldings = currentHoldings + amountToAddFloat;

      await prisma.bank.update({
        where: {
          id: existingReceivedTokenRecord.id,
        },
        data: {
          holdings: newHoldings.toString(),
          updatedAt: new Date(),
        },
      });
    }

    const existingSentTokenRecord = await prisma.bank.findFirst({
      where: {
        userAddress: normalizedAddress,
        tokenAddress: sentTokenAddress,
      },
    });

    if (existingSentTokenRecord) {
      const currentSentHoldings = parseFloat(existingSentTokenRecord.holdings.toString());
      const amountToSubtractFloat = parseFloat(tokenSentAmount);

      if (currentSentHoldings >= amountToSubtractFloat) {
        const newSentHoldings = currentSentHoldings - amountToSubtractFloat;

        await prisma.bank.update({
          where: {
            id: existingSentTokenRecord.id,
          },
          data: {
            holdings: newSentHoldings.toString(),
            updatedAt: new Date(),
          },
        });
      } else {
        console.warn(`Insufficient ${tokenSent} balance for user ${userAddress}`);
        return NextResponse.json({ error: `Insufficient ${tokenSent} balance` }, { status: 400 });
      }
    } else {
      console.warn(`No ${tokenSent} record found for user ${userAddress}`);
      return NextResponse.json({ error: `No ${tokenSent} record found` }, { status: 400 });
    }

    return NextResponse.json({ success: true, message: "Bank holdings updated successfully" });
  } catch (error) {
    console.error("Error updating bank holdings:", error);
    return NextResponse.json({ error: "Failed to update bank holdings" }, { status: 500 });
  }
}
