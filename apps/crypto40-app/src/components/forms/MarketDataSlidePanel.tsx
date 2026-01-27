"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@cryptex/ui";
import { useCoinbaseDataContextManual } from "../../contexts/coinbaseDataContext";
import assetAllocation from "@/constants/assetAllocation.json";

const TOP_ASSETS_COUNT = 40;
const topAssets = assetAllocation.assets.slice(0, TOP_ASSETS_COUNT);

// Animated digit component for odometer effect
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

// Rolling number display component
const RollingNumber = ({ value, prefix = "" }: { value: string; prefix?: string }) => {
  const characters = value.split("");

  return (
    <span className="inline-flex items-center">
      {prefix && <span>{prefix}</span>}
      {characters.map((char, index) => (
        <AnimatedDigit key={index} digit={char} index={index} />
      ))}
    </span>
  );
};

interface MarketDataSlidePanelProps {
  isOpen?: boolean;
}

export const MarketDataSlidePanel = ({ isOpen: controlledIsOpen }: MarketDataSlidePanelProps = {}) => {
  const [debugOffset, setDebugOffset] = useState(0);

  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : false;

  const {
    data: coinbaseData,
    isLoading: isLoadingCoinData,
    error: coinDataError,
    retry: retryCoinData,
    getPrice,
  } = useCoinbaseDataContextManual(isOpen);

  // Debug function to simulate price changes
  const handleDebugPriceChange = () => {
    setDebugOffset((prev) => prev + Math.random() * 100 - 50); // Random change between -50 and +50
  };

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

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ x: "-100%", opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "-100%", opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="absolute left-full top-24 w-80 max-h-[500px] bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden z-0"
          >
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between sticky top-0 bg-white dark:bg-gray-800">
              <h3 className="font-semibold text-gray-900 dark:text-white">Market Data</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDebugPriceChange}
                  className="text-xs px-2 py-1 bg-orange-500 hover:bg-orange-600 text-white rounded transition-colors"
                  title="Debug: Simulate price change"
                >
                  Test
                </button>
                <span className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded">
                  {isLoadingCoinData ? "Loading..." : coinDataError ? "Error" : `${topAssets.length} coins`}
                </span>
              </div>
            </div>

            <div className="overflow-y-auto max-h-[420px] p-4">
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
                    const basePrice = getPrice(assetData.coinbaseId);

                    if (!basePrice) return null;

                    // Apply debug offset as a percentage change for testing
                    const currentPrice = basePrice + (basePrice * debugOffset) / 10000;

                    return (
                      <div
                        key={assetData.coinbaseId}
                        className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700 last:border-0"
                      >
                        <div className="flex items-center space-x-2 flex-1">
                          <img
                            src={`/icons/${assetData.ticker.toLowerCase()}.png`}
                            alt={assetData.asset}
                            className="w-6 h-6 rounded-full"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = "/icons/crypto_40.png";
                            }}
                          />
                          <span className="font-medium text-sm">{assetData.ticker}</span>
                        </div>

                        <div className="text-right">
                          <div className="text-xs text-gray-600 dark:text-gray-400">{assetData.allocation}%</div>
                          <div className="text-sm font-medium">
                            <RollingNumber value={formatPrice(currentPrice)} prefix="$" />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-sm text-gray-600 dark:text-gray-400">No market data available</div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
