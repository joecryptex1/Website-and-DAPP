"use client";

import { Card } from "@cryptex/ui";
import { Button } from "@cryptex/ui";
import { Collapsible } from "@cryptex/ui";
import { SupportedTokens, SupportedSetTokens, TokenMetadata, SetTokenMetadata } from "../../constants/tokens";
import { useAccount } from "wagmi";
import { useOrderStatus } from "../../contexts/orderStatusContext";
import { SmartFormatter } from "../../utils/bigint";
import { useState } from "react";
import { useCoinGeckoData } from "../../hooks/useCoinGeckoData";
import assetAllocation from "@/constants/assetAllocation.json";

const TOP_ASSETS_COUNT = 40;
const topCoinGeckoIds = assetAllocation.assets.slice(0, TOP_ASSETS_COUNT).map((asset) => asset.coinGeckoId);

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
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    data: coinData,
    isLoading: isLoadingCoinData,
    error: coinDataError,
    retry: retryCoinData,
  } = useCoinGeckoData(topCoinGeckoIds);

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

  const formatPercentage = (value: number): string => {
    return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
  };

  const generateRandomAddress = (): string => {
    const randomBytes = new Uint8Array(20);
    crypto.getRandomValues(randomBytes);
    return "0x" + Array.from(randomBytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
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

  const rawIndexAmount =
    isDemoMode && typeof indexAmount === "string"
      ? indexAmount
      : SmartFormatter.formatForDisplay(
          typeof indexAmount === "string" ? BigInt(indexAmount) : indexAmount,
          SetTokenMetadata[selectedSetToken].decimals,
          false,
        );

  const rawQuotedAmount =
    isDemoMode && typeof quotedTokenAmount === "string"
      ? quotedTokenAmount
      : SmartFormatter.formatForDisplay(
          typeof quotedTokenAmount === "string" ? BigInt(quotedTokenAmount) : quotedTokenAmount,
          TokenMetadata[quotedToken].decimals,
          false,
        );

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

  const formatPrice = (price: number): string => {
    if (price < 0.01) {
      return price.toLocaleString(undefined, {
        style: "decimal",
        minimumFractionDigits: 6,
        maximumFractionDigits: 6,
      });
    }
    return price.toLocaleString(undefined, {
      style: "decimal",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const calculateUsdAllocation = (allocation: number, totalUsdAmountDecimal: number) => {
    return (allocation / 100) * totalUsdAmountDecimal;
  };

  const calculateTokenAmount = (usdAmount: number, tokenPrice: number) => {
    return usdAmount / tokenPrice;
  };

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

  const handleConfirmOrder = async () => {
    try {
      setError(null);
      setIsSubmitting(true);

      if (!isConnected || !address) {
        throw new Error("Please connect your wallet to continue");
      }

      const orderData = {
        price: rawQuotedAmount.toString(),
        amount: rawIndexAmount.toString(),
        orderTo: address,
        type: isIssuing ? "ISSUE" : "REDEEM",
        marketMaker: generateRandomAddress(),
        fee: calculateFee(quotedTokenAmountDecimal).toString(),
        tokenSent: isIssuing ? SupportedTokens.usdc : selectedSetToken,
        tokenSentAddress: isIssuing
          ? TokenMetadata[SupportedTokens.usdc].address
          : SetTokenMetadata[selectedSetToken].token,
        tokenSentAmount: isIssuing ? rawQuotedAmount.toString() : rawIndexAmount.toString(),

        tokenReceived: isIssuing ? selectedSetToken : SupportedTokens.usdc,
        tokenReceivedAddress: isIssuing
          ? SetTokenMetadata[selectedSetToken].token
          : TokenMetadata[SupportedTokens.usdc].address,
        tokenReceivedAmount: isIssuing ? expectedIndexAmount.toString() : amountAfterFee.toString(),
      };

      console.log("Submitting order:", orderData);

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(orderData),
      });

      const data = await response.json();

      if (!response.ok) {
        console.error("API Error Response:", data);
        throw new Error(
          data.details ? `Validation errors: ${data.details.join(", ")}` : data.error || "Failed to create order",
        );
      }

      showOrderStatus(data);
      onBack(true, action);
    } catch (error) {
      console.error("Error creating order:", error);
      setError(error instanceof Error ? error.message : "An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex justify-center">
      <Card variant="elevated" className="w-full max-w-lg">
        <div className="p-2">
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
                    {isIssuing ? formattedQuotedAmount : formattedIndexAmount} {isIssuing ? "USDC" : "CRYPTO40"}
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
                    {isIssuing ? formattedIndexAmount : formattedQuotedAmount} {isIssuing ? "CRYPTO40" : "USDC"}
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

          {/* Market Data Section */}
          <div className="mb-6">
            <Collapsible
              title="Market Data"
              badge={isLoadingCoinData ? "Loading..." : coinDataError ? "Error" : `${coinData.length} coins`}
              className="bg-white dark:bg-gray-800"
              contentClassName="space-y-3"
            >
              {isLoadingCoinData ? (
                <div className="text-sm text-gray-600 dark:text-gray-400">Loading market data...</div>
              ) : coinDataError ? (
                <div className="text-sm">
                  <div className="text-red-600 mb-2">Failed to load market data</div>
                  <Button variant="outline" size="sm" onClick={retryCoinData} className="text-sm">
                    Retry Loading
                  </Button>
                </div>
              ) : coinData.length > 0 ? (
                <div className="space-y-2">
                  {coinData.map((coin) => {
                    const assetData = assetAllocation.assets.find((asset) => asset.coinGeckoId === coin.id);

                    if (!assetData) return null;

                    const usdValue = calculateUsdAllocation(assetData.allocation, quotedTokenAmountDecimal);
                    const tokenAmount = calculateTokenAmount(usdValue, coin.current_price);

                    return (
                      <div
                        key={coin.id}
                        className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-700 last:border-0"
                      >
                        {/* Icon and Name */}
                        <div className="flex items-center space-x-3 flex-1">
                          <img
                            src={`/icons/${assetData.ticker.toLowerCase()}.png`}
                            alt={coin.name}
                            className="w-8 h-8 rounded-full"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = "/icons/crypto_40.png";
                            }}
                          />
                          <span className="font-medium">{coin.name}</span>
                        </div>

                        {/* Supply/Allocation */}
                        <div className="flex-1 text-right">
                          <div className="text-sm text-gray-600">{assetData.allocation}%</div>
                          <div className="font-medium">
                            {tokenAmount.toFixed(8)} {assetData.ticker}
                          </div>
                        </div>

                        {/* Price and USD Value */}
                        <div className="flex-1 text-right">
                          <div className="font-medium">${formatPrice(usdValue)}</div>
                          <div
                            className={`text-xs ${
                              coin.price_change_percentage_24h >= 0 ? "text-green-500" : "text-red-500"
                            }`}
                          >
                            {formatPercentage(coin.price_change_percentage_24h)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-sm text-gray-600 dark:text-gray-400">No market data available</div>
              )}
            </Collapsible>
          </div>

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
  );
};
