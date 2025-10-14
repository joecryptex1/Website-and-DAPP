"use client";

import { useMemo } from "react";
import { useSetTokenPrice } from "./useSetTokenPrice";
import { SupportedTokens, SupportedSetTokens } from "../constants/tokens";

interface TokenPriceData {
  priceUSD: number;
  isLoading: boolean;
  error?: string;
}

export const useTokenPrice = (tokenSymbol: string): TokenPriceData => {
  const isUSDC = tokenSymbol.toLowerCase() === SupportedTokens.usdc;

  const isSetToken = Object.values(SupportedSetTokens).some(
    (setToken) => setToken.toLowerCase() === tokenSymbol.toLowerCase(),
  );

  // Get oracle price for set tokens
  const {
    data: setTokenPriceData,
    isLoading: setTokenLoading,
    hasOracleError,
  } = useSetTokenPrice(isSetToken ? (tokenSymbol.toLowerCase() as SupportedSetTokens) : SupportedSetTokens.crypto40);

  const result = useMemo((): TokenPriceData => {
    if (isUSDC) {
      return {
        priceUSD: 1.0,
        isLoading: false,
      };
    }

    if (isSetToken) {
      return {
        priceUSD: setTokenPriceData?.priceOneSetToken || 0,
        isLoading: setTokenLoading,
        error: hasOracleError ? "Failed to load price" : undefined,
      };
    }

    // Fallback for unknown tokens
    return {
      priceUSD: 0,
      isLoading: false,
      error: "Unknown token",
    };
  }, [isUSDC, isSetToken, setTokenPriceData, setTokenLoading, hasOracleError]);

  return result;
};
