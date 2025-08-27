"use client";

import { Card } from "@cryptex/ui";
import { Button } from "@cryptex/ui";
import { SupportedTokens, SupportedSetTokens, TokenMetadata, SetTokenMetadata } from "../../constants/tokens";
import { formatUnits } from "viem";
import { useAccount } from "wagmi";
import { useOrderStatus } from "../../contexts/orderStatusContext";
import { SmartFormatter } from "../../utils/bigint";

interface OrderDetails {
  indexAmount: bigint;
  quotedTokenAmount: bigint;
  selectedSetToken: SupportedSetTokens;
  quotedToken: SupportedTokens;
  priceOneSetToken: number;
}

interface ConfirmOrderProps {
  onBack: (shouldClearForm?: boolean) => void;
  orderDetails: OrderDetails;
}

export const ConfirmOrder = ({ onBack, orderDetails }: ConfirmOrderProps) => {
  const { showOrderStatus } = useOrderStatus();
  const { address, isConnected } = useAccount();
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  const { indexAmount, quotedTokenAmount, selectedSetToken, quotedToken, priceOneSetToken } = orderDetails;

  const formatNumber = (value: number, maxDecimals = 6): string => {
    const fixed = value.toFixed(maxDecimals);
    const trimmed = fixed.replace(/\.?0+$/, "");
    return trimmed;
  };

  const generateRandomAddress = (): string => {
    const randomBytes = new Uint8Array(20);
    crypto.getRandomValues(randomBytes);
    return "0x" + Array.from(randomBytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  };

  const formattedIndexAmount = isDemoMode
    ? SmartFormatter.formatForDisplay(indexAmount, SetTokenMetadata[selectedSetToken].decimals, true)
    : formatNumber(parseFloat(formatUnits(indexAmount, SetTokenMetadata[selectedSetToken].decimals)));

  const formattedQuotedAmount = isDemoMode
    ? SmartFormatter.formatForDisplay(quotedTokenAmount, TokenMetadata[quotedToken].decimals, true)
    : formatNumber(parseFloat(formatUnits(quotedTokenAmount, TokenMetadata[quotedToken].decimals)));

  const quotedUsdValue = quotedToken === SupportedTokens.usdc ? formattedQuotedAmount : "0.00";
  const indexUsdValue = formattedQuotedAmount;

  // Calculate the correct price ratio using oracle data
  const priceRatio = formatNumber(priceOneSetToken, 2);

  const handleConfirmOrder = async () => {
    try {
      if (!isConnected || !address) {
        throw new Error("Wallet not connected");
      }

      const orderData = {
        price: formattedQuotedAmount.toString(),
        amount: formattedIndexAmount.toString(),
        orderTo: address,
        type: "ISSUE",
        marketMaker: generateRandomAddress(),
        fee: "0",
        amountReceived: formattedIndexAmount.toString(),
        tokenSent: SupportedTokens.usdc,
        tokenSentAddress: TokenMetadata[SupportedTokens.usdc].address,
        tokenSentAmount: formattedQuotedAmount.toString(),
      };

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(orderData),
      });

      if (!response.ok) {
        throw new Error("Failed to create order");
      }

      const createdOrder = await response.json();
      console.log("Order created:", createdOrder);

      showOrderStatus(createdOrder);
      onBack(true);
    } catch (error) {
      console.error("Error creating order:", error);
      // TODO: Handle error
    }
  };

  return (
    <div className="flex justify-center">
      <Card variant="elevated" className="w-full max-w-md">
        <div className="p-2">
          <Button onClick={() => onBack(false)} variant="ghost" size="sm" className="text-gray-600 font-bold">
            ← Back
          </Button>

          {/* Token Exchange Display */}
          <div className="flex items-center justify-between mb-8 px-0 mt-6">
            {/* Input Token */}
            <div className="flex-1 bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
              <div className="flex flex-col items-center gap-3">
                <img src={TokenMetadata[quotedToken].icon} alt={quotedToken} className="w-10 h-10 rounded-full" />
                <div className="text-center">
                  <div className="text-lg font-semibold">{formattedQuotedAmount} USDC</div>
                  <div className="text-sm text-gray-500">~${quotedUsdValue}</div>
                </div>
              </div>
            </div>

            {/* Arrow */}
            <div className="mx-4">
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="text-gray-400"
              >
                <path
                  d="M5 12H19M19 12L12 5M19 12L12 19"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            {/* Output Token */}
            <div className="flex-1 bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
              <div className="flex flex-col items-center gap-2">
                <img
                  src={SetTokenMetadata[selectedSetToken].icon}
                  alt={selectedSetToken}
                  className="w-10 h-10 rounded-full"
                />
                <div className="text-center">
                  <div className="text-lg font-semibold">{formattedIndexAmount} CRYPTO40</div>
                  <div className="text-sm text-gray-500">~${indexUsdValue}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Transaction Details */}
          <div className="space-y-4 mb-6">
            <div className="flex justify-between items-center">
              <span className="text-gray-600 dark:text-gray-400">Price</span>
              <div className="text-right">
                <div>
                  {priceRatio} {quotedToken.toUpperCase()} = 1 {selectedSetToken.toUpperCase()}
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center">
              <div className="flex items-center gap-1">
                <span className="text-gray-600 dark:text-gray-400">Fee</span>
                <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded">FREE</span>
              </div>
              <div className="text-right text-gray-900">$0.00</div>
            </div>

            <div className="flex justify-between items-center">
              <span className="text-gray-600 dark:text-gray-400">Expected to receive</span>
              <div className="text-right font-medium">
                {formattedIndexAmount} {selectedSetToken.toUpperCase()}
              </div>
            </div>
          </div>

          <Button
            size="lg"
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 text-lg font-medium disabled:bg-gray-400 disabled:cursor-not-allowed"
            onClick={handleConfirmOrder}
            disabled={!isConnected || !address}
          >
            {!isConnected || !address ? "Connect Wallet to Continue" : "Confirm Order"}
          </Button>
        </div>
      </Card>
    </div>
  );
};
