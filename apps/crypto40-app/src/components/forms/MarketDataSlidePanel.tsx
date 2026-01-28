"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@cryptex/ui";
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
      {suffix && <span className="ml-1">{suffix}</span>}
    </span>
  );
};

interface MarketDataSlidePanelProps {
  isOpen?: boolean;
  onToggle?: () => void;
  tokenAmount?: number;
}

const TOKEN_SYMBOL = "CRYPTEX40";

export const MarketDataSlidePanel = ({ isOpen: controlledIsOpen, tokenAmount = 1 }: MarketDataSlidePanelProps = {}) => {
  const [scrollState, setScrollState] = useState({ isAtTop: true, isAtBottom: false });
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : false;

  const handleScroll = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const { scrollTop, scrollHeight, clientHeight } = container;
    const isAtTop = scrollTop <= 5;
    const isAtBottom = scrollTop + clientHeight >= scrollHeight - 5;

    setScrollState({ isAtTop, isAtBottom });
  }, []);

  useEffect(() => {
    if (isOpen) {
      // This is a small delay to ensure content is rendered
      const timer = setTimeout(handleScroll, 100);
      return () => clearTimeout(timer);
    }
  }, [isOpen, handleScroll]);

  const {
    data: coinbaseData,
    isLoading: isLoadingCoinData,
    error: coinDataError,
    retry: retryCoinData,
    getPrice,
  } = useCoinbaseDataContextManual(isOpen);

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

  // Calculate token amounts based on the tokenAmount prop (default 1 Crypto40)
  const calculateUsdAllocation = (allocation: number) => {
    return (allocation / 100) * tokenAmount;
  };

  const calculateTokenAmount = (usdAmount: number, tokenPrice: number) => {
    return usdAmount / tokenPrice;
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ x: "-100%", y: "-50%", opacity: 0 }}
            animate={{ x: 0, y: "-50%", opacity: 1 }}
            exit={{ x: "-100%", y: "-50%", opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="absolute left-full top-1/2 w-80 max-h-[500px] bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 overflow-hidden z-0"
          >
            <div className="p-4 border-b border-gray-200 dark:border-gray-700 sticky top-0 bg-white dark:bg-gray-800">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900 dark:text-white">Market Data</h3>
                <span className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded">
                  {isLoadingCoinData ? "Loading..." : coinDataError ? "Error" : `${topAssets.length} coins`}
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Token values for {tokenAmount.toLocaleString(undefined, { maximumFractionDigits: 4 })} {TOKEN_SYMBOL}
              </p>
            </div>

            <div className="relative">
              <div
                className={`absolute top-0 left-0 right-0 h-8 bg-gradient-to-b from-white dark:from-gray-800 to-transparent pointer-events-none z-10 transition-opacity duration-200 ${
                  scrollState.isAtTop ? "opacity-0" : "opacity-100"
                }`}
                aria-hidden="true"
              />

              <div ref={scrollContainerRef} onScroll={handleScroll} className="overflow-y-auto max-h-[420px] p-4">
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
                          className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-700 last:border-0"
                        >
                          <div className="flex items-center space-x-2 flex-1 min-w-0">
                            <img
                              src={`/icons/${assetData.ticker.toLowerCase()}.png`}
                              alt={assetData.asset}
                              className="w-6 h-6 rounded-full flex-shrink-0"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = "/icons/crypto_40.png";
                              }}
                            />
                            <div className="min-w-0">
                              <span className="font-medium text-sm block">{assetData.ticker}</span>
                              <span className="text-xs text-gray-500 dark:text-gray-400">{assetData.allocation}%</span>
                            </div>
                          </div>

                          <div className="text-right flex-shrink-0">
                            <div className="text-sm font-medium">
                              <RollingNumber value={tokenAmount.toFixed(8)} suffix={assetData.ticker} />
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">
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
              </div>

              <div
                className={`absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-white dark:from-gray-800 to-transparent pointer-events-none z-10 transition-opacity duration-200 ${
                  scrollState.isAtBottom ? "opacity-0" : "opacity-100"
                }`}
                aria-hidden="true"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
