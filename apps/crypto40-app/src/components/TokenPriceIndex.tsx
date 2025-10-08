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
  onPriceChange?: (price: number) => void;
}

export const TokenPriceIndex = ({ priceOneSetToken, oracleAddress, onPriceChange }: TokenPriceIndexProps) => {
  const { selectedSetToken, isDemoMode } = useCrypto40Context();
  const setTokenMetadata = SetTokenMetadata[selectedSetToken];
  const refreshInterval = parseInt(process.env.NEXT_PUBLIC_ORACLE_REFRESH_INTERVAL || "10") * 1000;
  const tokenAddress = process.env.NEXT_PUBLIC_CRYPTO40_ADDRESS;

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [countdown, setCountdown] = useState(refreshInterval / 1000);

  const {
    price: oraclePrice,
    isLoading: isOracleLoading,
    error: oracleError,
    retry: retryOracle,
  } = usePriceOracle(isDemoMode ? undefined : oracleAddress);

  // This is only for demo mode
  const {
    isLoading: isTokenDataLoading,
    error: tokenDataError,
    retry: retryTokenData,
  } = useTokenData({
    tokenAddress,
    enabled: isDemoMode,
  });

  const basePrice = isDemoMode ? priceOneSetToken : oraclePrice > 0 ? oraclePrice : priceOneSetToken;

  const { simulatedPrice, generateNewPrice } = useDemoPriceSimulation({
    basePrice,
    variancePercent: 1,
  });

  // useEffect(() => {
  //   console.log("Price calculation:", {
  //     isDemoMode,
  //     basePrice,
  //     priceOneSetToken,
  //     currentPrice: simulatedPrice,
  //   });
  // }, [isDemoMode, basePrice, priceOneSetToken, simulatedPrice]);

  // Generate initial random price when component loads or base price changes
  useEffect(() => {
    if (basePrice > 0) {
      generateNewPrice();
    }
  }, [basePrice, generateNewPrice]);

  const handleManualRefresh = useCallback(async () => {
    if (isRefreshing) return;

    setIsRefreshing(true);
    try {
      if (isDemoMode) {
        await retryTokenData();
      } else {
        await retryOracle();
      }
      generateNewPrice();
      setCountdown(refreshInterval / 1000);
    } catch (error) {
      console.error("Manual refresh failed:", error);
    } finally {
      setIsRefreshing(false);
    }
  }, [isDemoMode, retryTokenData, retryOracle, refreshInterval, isRefreshing, generateNewPrice]);

  useEffect(() => {
    if (!isDemoMode && !oracleAddress) return;
    setCountdown(refreshInterval / 1000);

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          generateNewPrice();
          if (!isRefreshing) {
            handleManualRefresh();
          }
          return refreshInterval / 1000;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isDemoMode, oracleAddress, refreshInterval, handleManualRefresh, isRefreshing, generateNewPrice]);

  const currentPrice = simulatedPrice;

  const isCurrentlyLoading = isDemoMode ? isTokenDataLoading : isOracleLoading;

  const currentError = isDemoMode ? tokenDataError : oracleError;

  const retryFunction = isDemoMode ? retryTokenData : retryOracle;

  // Update parent when price changes
  useEffect(() => {
    if (currentPrice > 0 && onPriceChange) {
      onPriceChange(currentPrice);
    }
  }, [currentPrice, onPriceChange]);

  return (
    <div className="space-y-2">
      {/* Refresh indicator - positioned at top right */}
      {(oracleAddress || isDemoMode) && (
        <div className="flex justify-end items-center gap-2">
          <div className="relative group">
            {/* Add countdown display */}
            <span className="text-sm text-gray-500 dark:text-gray-400 mr-2">Refreshing in {countdown}s</span>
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
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
