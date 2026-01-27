"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Collapsible, Button } from "@cryptex/ui";
import { useCoinbaseDataContextManual } from "../../contexts/coinbaseDataContext";
import assetAllocation from "@/constants/assetAllocation.json";

const TOP_ASSETS_COUNT = 40;
const topAssets = assetAllocation.assets.slice(0, TOP_ASSETS_COUNT);

const AnimatedDigit = ({ digit, index }: { digit: string; index: number }) => {
  return (
    <span
      className="inline-block relative overflow-hidden h-[1.2em]"
      style={{ width: digit === "." || digit === "," ? "0.3em" : "0.6em" }}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={digit}
          initial={{ y: "100%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "-100%", opacity: 0 }}
          transition={{
            type: "spring",
            stiffness: 300,
            damping: 30,
            delay: index * 0.02,
          }}
          className="absolute inset-0 flex items-center justify-center"
        >
          {digit}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

const RollingNumber = ({ value, prefix = "", suffix = "" }: { value: string; prefix?: string; suffix?: string }) => {
  const characters = value.split("");

  return (
    <span className="inline-flex items-center">
      {prefix && <span>{prefix}</span>}
      {characters.map((char, index) => (
        <AnimatedDigit key={index} digit={char} index={index} />
      ))}
      {suffix && <span>{suffix}</span>}
    </span>
  );
};

export const MarketDataSection = () => {
  const [isExpanded, setIsExpanded] = useState(false);

  const {
    data: coinbaseData,
    isLoading: isLoadingCoinData,
    error: coinDataError,
    retry: retryCoinData,
    getPrice,
  } = useCoinbaseDataContextManual(isExpanded);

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

  const BASE_USD_AMOUNT = 1;

  const calculateUsdAllocation = (allocation: number) => {
    return (allocation / 100) * BASE_USD_AMOUNT;
  };

  const calculateTokenAmount = (usdAmount: number, tokenPrice: number) => {
    return usdAmount / tokenPrice;
  };

  return (
    <Collapsible
      title="Market Data"
      badge={isLoadingCoinData ? "Loading..." : coinDataError ? "Error" : `${topAssets.length} coins`}
      className="bg-white dark:bg-gray-800"
      contentClassName="space-y-3"
      onOpenChange={setIsExpanded}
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
      ) : coinbaseData ? (
        <div className="space-y-2">
          {topAssets.map((assetData) => {
            const currentPrice = getPrice(assetData.coinbaseId);

            if (!currentPrice) return null;

            const usdValue = calculateUsdAllocation(assetData.allocation);
            const tokenAmount = calculateTokenAmount(usdValue, currentPrice);

            return (
              <div
                key={assetData.coinbaseId}
                className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-700 last:border-0"
              >
                <div className="flex items-center space-x-3 flex-1">
                  <img
                    src={`/icons/${assetData.ticker.toLowerCase()}.png`}
                    alt={assetData.asset}
                    className="w-8 h-8 rounded-full"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/icons/crypto_40.png";
                    }}
                  />
                  <span className="font-medium">{assetData.asset}</span>
                </div>

                <div className="flex-1 text-right">
                  <div className="text-sm text-gray-600">{assetData.allocation}%</div>
                  <div className="font-medium">
                    <RollingNumber value={tokenAmount.toFixed(8)} suffix={` ${assetData.ticker}`} />
                  </div>
                </div>

                <div className="flex-1 text-right">
                  <div className="font-medium">
                    <RollingNumber value={formatPrice(usdValue)} prefix="$" />
                  </div>
                  <div className="text-xs text-gray-500">
                    <RollingNumber value={formatPrice(currentPrice)} prefix="@$" />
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
  );
};
