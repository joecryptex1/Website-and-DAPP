"use client";

import { useState, useEffect } from "react";
import { useMediaQuery } from "react-responsive";
import { Card } from "@cryptex/ui";
import { Button } from "@cryptex/ui";
import { SupportedTokens, SupportedSetTokens, TokenMetadata, SetTokenMetadata } from "../../constants/tokens";
import { useAccount } from "wagmi";
import { useOrderStatus } from "../../contexts/orderStatusContext";
import { SmartFormatter } from "../../utils/bigint";
import { useCreateOrder } from "../../hooks/useCreateOrder";
import { parseUnits } from "viem";
import { MarketDataSlidePanel } from "./MarketDataSlidePanel";
import { MarketDataSection } from "./MarketDataSection";

enum TradeActions {
  issue = "issue",
  redeem = "redeem",
  info = "info",
}

interface OrderDetails {
  indexAmount: string | bigint;
  quotedTokenAmount: string | bigint;
  selectedSetToken: SupportedSetTokens;
  quotedToken: SupportedTokens;
  priceOneSetToken: number;
  action: TradeActions;
}

interface ConfirmOrderProps {
  onBack: (shouldClearForm?: boolean, action?: TradeActions) => void;
  orderDetails: OrderDetails;
}

export const ConfirmOrder = ({ onBack, orderDetails }: ConfirmOrderProps) => {
  const { showOrderStatus } = useOrderStatus();
  const { address, isConnected } = useAccount();
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
  const isMobile = useMediaQuery({ query: "(max-width: 600px)" });
  const [isMarketPanelOpen, setIsMarketPanelOpen] = useState(true); // Open by default

  const { createOrder, isLoading: isSubmitting, error: orderError, orderResult, reset: resetOrder } = useCreateOrder();

  const handleMarketDataToggle = () => {
    setIsMarketPanelOpen(!isMarketPanelOpen);
  };

  const { indexAmount, quotedTokenAmount, selectedSetToken, quotedToken, priceOneSetToken, action } = orderDetails;
  const isIssuing = action === TradeActions.issue;

  const handleBack = () => {
    onBack(false, action);
  };

  const formatNumber = (value: number, maxDecimals = 6): string => {
    const fixed = value.toFixed(maxDecimals);
    const trimmed = fixed.replace(/\.?0+$/, "");
    return trimmed;
  };

  const indexAmountDecimal =
    isDemoMode && typeof indexAmount === "string"
      ? parseFloat(indexAmount)
      : parseFloat(
          SmartFormatter.formatBalance(
            typeof indexAmount === "string" ? BigInt(indexAmount) : indexAmount,
            SetTokenMetadata[selectedSetToken].decimals,
            false,
          ),
        );

  const quotedTokenAmountDecimal =
    isDemoMode && typeof quotedTokenAmount === "string"
      ? parseFloat(quotedTokenAmount)
      : parseFloat(
          SmartFormatter.formatBalance(
            typeof quotedTokenAmount === "string" ? BigInt(quotedTokenAmount) : quotedTokenAmount,
            TokenMetadata[quotedToken].decimals,
            false,
          ),
        );

  const isDecimalString = (val: string | bigint): boolean => typeof val === "string" && val.includes(".");

  const contractIndexAmount = isDecimalString(indexAmount)
    ? parseUnits(indexAmount as string, SetTokenMetadata[selectedSetToken].decimals).toString()
    : typeof indexAmount === "string"
      ? indexAmount
      : indexAmount.toString();

  const contractQuotedAmount = isDecimalString(quotedTokenAmount)
    ? parseUnits(quotedTokenAmount as string, TokenMetadata[quotedToken].decimals).toString()
    : typeof quotedTokenAmount === "string"
      ? quotedTokenAmount
      : quotedTokenAmount.toString();

  const formattedIndexAmount = indexAmountDecimal.toLocaleString(undefined, {
    style: "decimal",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  const formattedQuotedAmount = quotedTokenAmountDecimal.toLocaleString(undefined, {
    style: "decimal",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });

  const quotedUsdValue = quotedToken === SupportedTokens.usdc ? formattedQuotedAmount : "0.00";
  const indexUsdValue = formattedQuotedAmount;

  // Calculate the correct price ratio using oracle data
  const priceRatio = formatNumber(priceOneSetToken, 2);

  const FEE_PERCENTAGE = 1.5;

  const calculateFee = (amountDecimal: number) => {
    return (amountDecimal * FEE_PERCENTAGE) / 100;
  };

  const calculateAmountAfterFee = (amountDecimal: number) => {
    const fee = calculateFee(amountDecimal);
    return amountDecimal - fee;
  };

  const amountAfterFee = calculateAmountAfterFee(quotedTokenAmountDecimal);
  const expectedIndexAmount = amountAfterFee / priceOneSetToken;

  // Handle successful order creation
  useEffect(() => {
    if (orderResult) {
      showOrderStatus(orderResult);
      onBack(true, action);
      resetOrder();
    }
  }, [orderResult, showOrderStatus, onBack, action, resetOrder]);

  const handleConfirmOrder = async () => {
    if (!isConnected || !address) {
      return;
    }

    await createOrder({
      amount: isIssuing ? contractQuotedAmount : contractIndexAmount,
      orderType: isIssuing ? "BUY" : "SELL",
      maxSlippage: FEE_PERCENTAGE,
      tokenSent: isIssuing ? SupportedTokens.usdc : selectedSetToken,
      tokenSentAddress: isIssuing
        ? TokenMetadata[SupportedTokens.usdc].address
        : SetTokenMetadata[selectedSetToken].token,
      tokenSentAmount: isIssuing ? contractQuotedAmount : contractIndexAmount,
      tokenReceived: isIssuing ? selectedSetToken : SupportedTokens.usdc,
      tokenReceivedAddress: isIssuing
        ? SetTokenMetadata[selectedSetToken].token
        : TokenMetadata[SupportedTokens.usdc].address,
      tokenReceivedAmount: isIssuing ? expectedIndexAmount.toString() : amountAfterFee.toString(),
      fee: calculateFee(quotedTokenAmountDecimal).toString(),
      price: contractQuotedAmount,
    });
  };

  const error = orderError?.message ?? null;

  return (
    <div className="flex justify-center">
      <div className="relative w-full max-w-lg">
        {!isMobile && <MarketDataSlidePanel isOpen={isMarketPanelOpen} tokenAmount={indexAmountDecimal} />}
        <Card variant="elevated" className="w-full relative z-10">
          <div className={`${!isMobile ? "p-2" : "p-1"}`}>
            <Button onClick={handleBack} variant="ghost" size="sm" className="text-gray-600 font-bold">
              ← Back
            </Button>

            {/* Token Exchange Display */}
            <div className="flex items-center justify-between mb-8 px-0 mt-6">
              {/* Input Token */}
              <div className="flex-1 bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
                <div className="flex flex-col items-center gap-3">
                  <img
                    src={isIssuing ? TokenMetadata[quotedToken].icon : SetTokenMetadata[selectedSetToken].icon}
                    alt={isIssuing ? quotedToken : selectedSetToken}
                    className="w-10 h-10 rounded-full"
                  />
                  <div className="text-center">
                    <div className="text-lg font-semibold">
                      {isIssuing ? formattedQuotedAmount : formattedIndexAmount} {isIssuing ? "USDC" : "CRYPTEX40"}
                    </div>
                    <div className="text-sm text-gray-500">~${isIssuing ? quotedUsdValue : indexUsdValue}</div>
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
                    src={isIssuing ? SetTokenMetadata[selectedSetToken].icon : TokenMetadata[quotedToken].icon}
                    alt={isIssuing ? selectedSetToken : quotedToken}
                    className="w-10 h-10 rounded-full"
                  />
                  <div className="text-center">
                    <div className="text-lg font-semibold">
                      {isIssuing ? formattedIndexAmount : formattedQuotedAmount} {isIssuing ? "CRYPTEX40" : "USDC"}
                    </div>
                    <div className="text-sm text-gray-500">~${isIssuing ? indexUsdValue : quotedUsdValue}</div>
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
                  <span className="text-gray-600 dark:text-gray-400">Slippage Tolerance</span>
                  <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded">{FEE_PERCENTAGE}%</span>
                </div>
                <div className="text-right text-gray-900">
                  ${formatNumber(calculateFee(quotedTokenAmountDecimal), 2)} {quotedToken.toUpperCase()}
                </div>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">Expected to receive</span>
                <div className="text-right font-medium">
                  {isIssuing
                    ? `${formatNumber(expectedIndexAmount, 4)} ${selectedSetToken.toUpperCase()}`
                    : `${formatNumber(amountAfterFee, 2)} ${quotedToken.toUpperCase()}`}
                </div>
              </div>
            </div>

            {/* Market Data Toggle Button (Desktop) */}
            {!isMobile && (
              <button
                type="button"
                onClick={handleMarketDataToggle}
                className={`w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg transition-all mb-6 ${
                  isMarketPanelOpen
                    ? "bg-purple-600 dark:bg-purple-700 border border-purple-700 dark:border-purple-600 shadow-md ring-2 ring-purple-300 dark:ring-purple-500"
                    : "bg-purple-50 dark:bg-purple-900/20 hover:bg-purple-100 dark:hover:bg-purple-900/30 border border-purple-200 dark:border-purple-800"
                }`}
                aria-label="Toggle Market Data Panel"
                aria-pressed={isMarketPanelOpen}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    handleMarketDataToggle();
                  }
                }}
              >
                <svg
                  className={`w-4 h-4 ${isMarketPanelOpen ? "text-white" : "text-purple-600 dark:text-purple-400"}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                  />
                </svg>
                <span
                  className={`text-sm font-medium ${
                    isMarketPanelOpen ? "text-white" : "text-purple-700 dark:text-purple-300"
                  }`}
                >
                  Market Data
                </span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${
                    isMarketPanelOpen
                      ? "bg-purple-500 dark:bg-purple-800 text-white"
                      : "bg-purple-200 dark:bg-purple-800 text-purple-700 dark:text-purple-300"
                  }`}
                >
                  40 coins
                </span>
              </button>
            )}

            {/* Market Data Section (Mobile) */}
            {isMobile && <MarketDataSection />}

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">{error}</div>
            )}

            <Button
              size="lg"
              className="w-full bg-purple-deep hover:bg-purple-vibrant text-white py-4 text-lg font-medium disabled:bg-gray-400 disabled:cursor-not-allowed"
              onClick={handleConfirmOrder}
              disabled={!isConnected || !address || isSubmitting}
              isLoading={isSubmitting}
            >
              {!isConnected || !address
                ? "Connect Wallet to Continue"
                : isSubmitting
                  ? `Confirming Order...`
                  : `Confirm Order`}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};
