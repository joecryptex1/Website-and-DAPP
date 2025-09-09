"use client";

import React, { useState, useEffect, useCallback } from "react";
import { usePriceOracle } from "../hooks/usePriceOracle";
import { useCrypto40Context } from "../contexts/crypto40Context";
import { useTokenData } from "../hooks/useTokenData";
import { useDemoPriceSimulation } from "../hooks/useDemoPriceSimulation";
import { SetTokenMetadata } from "../constants/tokens";
import { TYPOGRAPHY_STYLES } from "../constants/styles";

export interface TokenPriceIndexProps {
  priceOneSetToken: number;
  oracleAddress?: `0x${string}`;
}

export const TokenPriceIndex = ({ priceOneSetToken, oracleAddress }: TokenPriceIndexProps) => {
  const { selectedSetToken, isDemoMode } = useCrypto40Context();
  const setTokenMetadata = SetTokenMetadata[selectedSetToken];
  const refreshInterval = parseInt(process.env.NEXT_PUBLIC_ORACLE_REFRESH_INTERVAL || "60") * 1000;
  const tokenAddress = process.env.NEXT_PUBLIC_CRYPTO40_ADDRESS;

  const [isRefreshing, setIsRefreshing] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [countdown, setCountdown] = useState(0);

  // Get real-time price from oracle (only when not in demo mode)
  const {
    price: oraclePrice,
    isLoading: isOracleLoading,
    error: oracleError,
    retry: retryOracle,
    isStale: isOracleStale,
  } = usePriceOracle(isDemoMode ? undefined : oracleAddress);

  // Get token data from database (only in demo mode)
  const {
    data: tokenData,
    isLoading: isTokenDataLoading,
    error: tokenDataError,
    retry: retryTokenData,
  } = useTokenData({
    tokenAddress,
    enabled: isDemoMode,
  });

  const basePriceForDemo = tokenData ? tokenData.oraclePrice : priceOneSetToken;

  const { simulatedPrice, isSimulating } = useDemoPriceSimulation({
    basePrice: basePriceForDemo,
    variancePercent: 20,
    updateInterval: 3000,
    enabled: isDemoMode,
  });

  const handleManualRefresh = useCallback(async () => {
    if (isRefreshing) return;

    setIsRefreshing(true);
    try {
      if (isDemoMode) {
        await retryTokenData();
      } else {
        await retryOracle();
      }
      setCountdown(refreshInterval / 1000);
    } catch (error) {
      console.error("Manual refresh failed:", error);
    } finally {
      setIsRefreshing(false);
    }
  }, [isDemoMode, retryTokenData, retryOracle, refreshInterval, isRefreshing]);

  // Auto-refresh countdown and trigger
  useEffect(() => {
    if (!isDemoMode && !oracleAddress) return;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          // Only trigger auto-refresh if there's no error
          const hasError = isDemoMode ? tokenDataError : oracleError;
          if (!isRefreshing && !hasError) {
            handleManualRefresh();
          }
          return refreshInterval / 1000;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isDemoMode, oracleAddress, refreshInterval, handleManualRefresh, isRefreshing, oracleError, tokenDataError]);

  const currentPrice = isDemoMode ? simulatedPrice : oraclePrice > 0 ? oraclePrice : priceOneSetToken;

  const isCurrentlyLoading = isDemoMode ? isTokenDataLoading : isOracleLoading;

  const currentError = isDemoMode ? tokenDataError : oracleError;

  const retryFunction = isDemoMode ? retryTokenData : retryOracle;

  return (
    <div className="space-y-2">
      {/* Refresh indicator - positioned at top right */}
      {(oracleAddress || isDemoMode) && (
        <div className="flex justify-end items-center gap-2">
          {/* Demo mode indicator */}
          {isDemoMode && (
            <div className="flex items-center gap-1 text-xs text-purple-deep dark:text-purple-vibrant">
              <div
                className={`w-2 h-2 rounded-full ${isSimulating ? "bg-green-500 animate-pulse" : "bg-gray-400"}`}
              ></div>
              <span>{isSimulating ? "Live Demo" : "Demo Mode"}</span>
            </div>
          )}

          <div className="relative group">
            <button
              onClick={handleManualRefresh}
              disabled={isRefreshing || isCurrentlyLoading}
              className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
              title={isDemoMode ? "Click to refresh demo data" : "Click to refresh now"}
            >
              <svg
                className={`w-4 h-4 text-gray-500 dark:text-gray-400 ${isRefreshing || isCurrentlyLoading ? "animate-spin" : ""}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
            </button>
          </div>
        </div>
      )}

      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
        <div className="flex items-center justify-between">
          {/* Left side: Token icon and info */}
          <div className="flex items-center gap-4">
            <img src={setTokenMetadata.icon} alt={setTokenMetadata.symbol} className="w-12 h-12" />
            <div className="flex flex-col">
              <h3 className={TYPOGRAPHY_STYLES.h3}>{setTokenMetadata.symbol}</h3>
              <p className="text-xs text-gray-600 dark:text-gray-400">{setTokenMetadata.name}</p>
            </div>
          </div>

          {/* Center: Vertical divider line */}
          <div className="mx-6">
            <div className="w-px h-16 bg-gray-600 dark:bg-gray-600 rounded-full"></div>
          </div>

          {/* Right side: Price display */}
          <div className="text-right">
            {isCurrentlyLoading ? (
              <div className="flex flex-col items-center justify-center h-16 w-24">
                <div className="animate-spin rounded-full h-6 w-6 border-2 border-green-600 border-t-transparent dark:border-green-400 dark:border-t-transparent"></div>
              </div>
            ) : currentError ? (
              <div className="flex flex-col items-end">
                <span className="text-red-600 dark:text-red-400 text-sm">
                  {isDemoMode ? "Data Error" : "Oracle Error"}
                </span>
                <button
                  onClick={retryFunction}
                  className="text-purple-deep dark:text-purple-vibrant hover:underline text-xs"
                >
                  Retry
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-end">
                <span className={TYPOGRAPHY_STYLES.price}>${currentPrice.toFixed(2)}</span>
                {isDemoMode ? (
                  <span className="text-xs text-purple-deep dark:text-purple-vibrant">
                    {isSimulating ? "Simulated price" : "Demo data"}
                  </span>
                ) : (
                  oracleAddress &&
                  oraclePrice > 0 &&
                  oraclePrice !== priceOneSetToken && (
                    <span className="text-xs text-purple-deep dark:text-purple-vibrant">
                      {isOracleStale ? "Stale data" : "Live oracle"}
                    </span>
                  )
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
