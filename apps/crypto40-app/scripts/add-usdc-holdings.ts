import { PrismaClient } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";

if (!process.env.NEXT_PUBLIC_USDC_ADDRESS) {
  throw new Error("NEXT_PUBLIC_USDC_ADDRESS environment variable is not set");
}

const USDC_ADDRESS = process.env.NEXT_PUBLIC_USDC_ADDRESS.toLowerCase();
const AMOUNT_TO_ADD = new Decimal(10000);

async function addUsdcHoldings(userAddress: string) {
  const prisma = new PrismaClient();

  try {
    userAddress = userAddress.toLowerCase();
    const existingBank = await prisma.bank.findFirst({
      where: {
        AND: [{ userAddress }, { tokenAddress: USDC_ADDRESS }],
      },
    });

    if (existingBank) {
      const updatedBank = await prisma.bank.update({
        where: {
          id: existingBank.id,
        },
        data: {
          holdings: existingBank.holdings.add(AMOUNT_TO_ADD),
        },
      });
      console.log(`Successfully updated holdings for user ${userAddress}`);
      console.log("New holdings:", updatedBank.holdings.toString());
    } else {
      const newBank = await prisma.bank.create({
        data: {
          userAddress,
          tokenAddress: USDC_ADDRESS,
          holdings: AMOUNT_TO_ADD,
        },
      });
      console.log(`Successfully created new bank record for user ${userAddress}`);
      console.log("Holdings:", newBank.holdings.toString());
    }
  } catch (error) {
    console.error("Error updating holdings:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Get user address from command line arguments
const userAddress = process.argv[2];

if (!userAddress) {
  console.error("Please provide a user address as an argument");
  process.exit(1);
}

addUsdcHoldings(userAddress).catch((error) => {
  console.error("Failed to add USDC holdings:", error);
  process.exit(1);
});
