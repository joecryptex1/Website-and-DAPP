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
        address: TokenMetadata[token].address,
      })),
      ...Object.values(SupportedSetTokens).map((setToken) => ({
        type: "setToken" as const,
        key: setToken,
        address: SetTokenMetadata[setToken].token,
      })),
    ];

    const bankRecords = await Promise.all(
      allTokens.map(async (tokenInfo) => {
        const lowerUserAddress = userAddress.toLowerCase();
        const lowerTokenAddress = tokenInfo.address.toLowerCase();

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
    const { userAddress, amountToAdd, tokenSentAmount, tokenSent } = body;

    if (!userAddress || !amountToAdd) {
      return NextResponse.json({ error: "userAddress and amountToAdd are required" }, { status: 400 });
    }

    const lowerUserAddress = userAddress.toLowerCase();

    const crypto40TokenAddress = SetTokenMetadata.crypto40.token.toLowerCase();

    //Adding the tokens the user is receiving
    const existingCrypto40Record = await prisma.bank.findFirst({
      where: {
        userAddress: lowerUserAddress,
        tokenAddress: crypto40TokenAddress,
      },
    });

    if (!existingCrypto40Record) {
      await prisma.bank.create({
        data: {
          userAddress: lowerUserAddress,
          tokenAddress: crypto40TokenAddress,
          holdings: amountToAdd,
        },
      });
    } else {
      const currentHoldings = BigInt(existingCrypto40Record.holdings.toString());
      const amountToAddBigInt = BigInt(amountToAdd);
      const newHoldings = currentHoldings + amountToAddBigInt;

      await prisma.bank.update({
        where: {
          id: existingCrypto40Record.id,
        },
        data: {
          holdings: newHoldings.toString(),
          updatedAt: new Date(),
        },
      });
    }

    // Subtract the sent tokens
    if (tokenSentAmount && tokenSent) {
      let sentTokenAddress: string;

      if (tokenSent.toLowerCase() === "usdc") {
        sentTokenAddress = TokenMetadata.usdc.address.toLowerCase();
      } else {
        console.warn(`Unknown token type: ${tokenSent}`);
        return NextResponse.json({ success: true, message: "Received tokens updated, but sent token not recognized" });
      }

      const existingSentTokenRecord = await prisma.bank.findFirst({
        where: {
          userAddress: lowerUserAddress,
          tokenAddress: sentTokenAddress,
        },
      });

      if (existingSentTokenRecord) {
        const currentSentHoldings = BigInt(existingSentTokenRecord.holdings.toString());
        const amountToSubtractBigInt = BigInt(tokenSentAmount);

        if (currentSentHoldings >= amountToSubtractBigInt) {
          const newSentHoldings = currentSentHoldings - amountToSubtractBigInt;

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
        }
      } else {
        console.warn(`No ${tokenSent} record found for user ${userAddress}`);
      }
    }

    return NextResponse.json({ success: true, message: "Bank holdings updated successfully" });
  } catch (error) {
    console.error("Error updating bank holdings:", error);
    return NextResponse.json({ error: "Failed to update bank holdings" }, { status: 500 });
  }
}
