"use client";

import { Card } from "@cryptex/ui";
import { Button } from "@cryptex/ui";
import { SupportedTokens, SupportedSetTokens, TokenMetadata, SetTokenMetadata } from "../../constants/tokens";
import { formatUnits } from "viem";
import { useState } from "react";
import { Order, OrderStatus, OrderType as DbOrderType, Prisma } from "@prisma/client";
import OrderStatusModal from "./OrderStatusModal";

interface OrderDetails {
  indexAmount: bigint;
  quotedTokenAmount: bigint;
  selectedSetToken: SupportedSetTokens;
  quotedToken: SupportedTokens;
}

interface ConfirmOrderProps {
  onBack: () => void;
  orderDetails: OrderDetails;
}

export const ConfirmOrder = ({ onBack, orderDetails }: ConfirmOrderProps) => {
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);

  const { indexAmount, quotedTokenAmount, selectedSetToken, quotedToken } = orderDetails;

  const formatNumber = (value: number, maxDecimals = 6): string => {
    const fixed = value.toFixed(maxDecimals);
    const trimmed = fixed.replace(/\.?0+$/, "");
    return trimmed;
  };

  const formattedIndexAmount = formatNumber(
    parseFloat(formatUnits(indexAmount, SetTokenMetadata[selectedSetToken].decimals)),
  );
  const formattedQuotedAmount = formatNumber(
    parseFloat(formatUnits(quotedTokenAmount, TokenMetadata[quotedToken].decimals)),
  );

  // Calculate approximate USD values (assuming USDC is 1:1 with USD)
  const quotedUsdValue = quotedToken === SupportedTokens.usdc ? formattedQuotedAmount : "0.00";
  const indexUsdValue = formattedQuotedAmount; // Since we're using USDC as input, the value is the same

  const handleConfirmOrder = async () => {
    try {
      // TODO: Implement actual transaction
      console.log("Executing transaction...");

      // For now, create a mock order to demonstrate the modal
      const mockOrder: Order = {
        id: crypto.randomUUID(),
        status: "SUBMITTED" as OrderStatus,
        price: new Prisma.Decimal(quotedTokenAmount.toString()),
        amount: new Prisma.Decimal(indexAmount.toString()),
        date: new Date(),
        orderTo: "0x...",
        transactionId: "0x" + Math.random().toString(16).slice(2),
        type: "ISSUE" as DbOrderType,
        marketMaker: "0x...",
        fee: new Prisma.Decimal(0),
        amountReceived: new Prisma.Decimal(indexAmount.toString()),
        tokenSent: quotedToken,
        tokenSentAddress: "0x...",
        tokenSentAmount: new Prisma.Decimal(quotedTokenAmount.toString()),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      setCurrentOrder(mockOrder);
      setIsStatusModalOpen(true);

      // Simulate order status updates
      setTimeout(() => {
        setCurrentOrder((prev) => (prev ? { ...prev, status: "IN_PROCESS" as OrderStatus } : null));
      }, 2000);

      setTimeout(() => {
        setCurrentOrder((prev) => (prev ? { ...prev, status: "COMPLETED" as OrderStatus } : null));
      }, 4000);
    } catch (error) {
      console.error("Error executing transaction:", error);
      // Handle error appropriately
    }
  };

  return (
    <div className="flex justify-center">
      <Card variant="elevated" className="w-full max-w-md">
        <div className="p-6">
          <div className="flex items-center mb-6">
            <Button onClick={onBack} variant="ghost" size="sm" className="text-gray-600">
              ← Back
            </Button>
            <div className="flex-grow text-center text-xl font-semibold">Confirm Order</div>
          </div>

          {/* Token Exchange Display */}
          <div className="flex items-center justify-between mb-8 px-4">
            {/* Input Token */}
            <div className="flex-1 bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">Sell amount</div>
              <div className="flex items-center gap-3">
                <img src={TokenMetadata[quotedToken].icon} alt={quotedToken} className="w-10 h-10 rounded-full" />
                <div>
                  <div className="text-xl font-semibold">{formattedQuotedAmount}</div>
                  <div className="text-sm text-gray-500">${quotedUsdValue}</div>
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
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">Receive (before fees)</div>
              <div className="flex items-center gap-3">
                <img
                  src={SetTokenMetadata[selectedSetToken].icon}
                  alt={selectedSetToken}
                  className="w-10 h-10 rounded-full"
                />
                <div>
                  <div className="text-xl font-semibold">{formattedIndexAmount}</div>
                  <div className="text-sm text-gray-500">${indexUsdValue}</div>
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
                  1 {quotedToken.toUpperCase()} = {formattedIndexAmount} {selectedSetToken.toUpperCase()}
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
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-4 text-lg font-medium"
            onClick={handleConfirmOrder}
          >
            Confirm Issue Token
          </Button>
        </div>
      </Card>

      {/* Order Status Modal */}
      {currentOrder && (
        <OrderStatusModal isOpen={isStatusModalOpen} onClose={() => setIsStatusModalOpen(false)} order={currentOrder} />
      )}
    </div>
  );
};
