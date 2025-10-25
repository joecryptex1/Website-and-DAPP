"use client";

import { useMemo, useState, useEffect } from "react";
import { useTokenHoldings } from "./useTokenHoldings";
import { useTokenPrice } from "./useTokenPrice";
import { SmartFormatter } from "../utils/bigint";
import { TokenMetadata, SetTokenMetadata, SupportedTokens, SupportedSetTokens } from "../constants/tokens";

interface PortfolioValue {
  totalValue: number;
  dailyChange: number;
  dailyChangePercent: number;
  isLoading: boolean;
  error?: string;
}

interface TokenHoldingValue {
  symbol: string;
  balance: number;
  price: number;
  value: number;
}

export const useTotalPortfolioValue = (): PortfolioValue => {
  const { holdings, isLoading: holdingsLoading, error: holdingsError } = useTokenHoldings();
  const [previousValue, setPreviousValue] = useState<number | null>(null);

  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  const tokenHoldings = useMemo(() => {
    return holdings.map((holding) => {
      const usdcToken = Object.values(SupportedTokens).find(
        (token) => TokenMetadata[token].address.toLowerCase() === holding.tokenAddress.toLowerCase(),
      );

      const setToken = Object.values(SupportedSetTokens).find(
        (token) => SetTokenMetadata[token].token.toLowerCase() === holding.tokenAddress.toLowerCase(),
      );

      let symbol: string;
      let decimals: number;

      if (usdcToken) {
        symbol = TokenMetadata[usdcToken].symbol;
        decimals = TokenMetadata[usdcToken].decimals;
      } else if (setToken) {
        symbol = SetTokenMetadata[setToken].symbol;
        decimals = SetTokenMetadata[setToken].decimals;
      } else {
        symbol = "UNKNOWN";
        decimals = 18;
      }

      return {
        ...holding,
        symbol,
        decimals,
      };
    });
  }, [holdings]);

  const tokenPrices = {
    [SupportedTokens.usdc]: useTokenPrice(SupportedTokens.usdc),
    [SupportedSetTokens.crypto40]: useTokenPrice(SupportedSetTokens.crypto40),
  };

  const portfolioCalculation = useMemo(() => {
    if (holdingsLoading) {
      return {
        totalValue: 0,
        tokenValues: [],
        isLoading: true,
      };
    }

    if (holdingsError) {
      return {
        totalValue: 0,
        tokenValues: [],
        isLoading: false,
        error: holdingsError,
      };
    }

    const tokenValues: TokenHoldingValue[] = [];
    let totalValue = 0;
    let anyPriceLoading = false;

    for (const holding of tokenHoldings) {
      const priceData = tokenPrices[holding.symbol.toLowerCase() as keyof typeof tokenPrices];

      if (priceData?.isLoading) {
        anyPriceLoading = true;
        continue;
      }

      if (priceData?.priceUSD) {
        let balanceNumber: number;

        // Check if balance contains a decimal point (from database in demo mode)
        const balanceStr = holding.balance || "0";
        const isDecimalString = balanceStr.includes(".");

        if (isDecimalString || isDemoMode) {
          // Demo mode or already formatted: parse directly
          balanceNumber = parseFloat(balanceStr);
        } else {
          // Production mode with raw BigInt string: convert with proper decimals
          const balanceBigInt = BigInt(balanceStr);
          const formattedBalance = SmartFormatter.formatForDisplay(balanceBigInt, holding.decimals, false);
          balanceNumber = parseFloat(formattedBalance) || 0;
        }

        const tokenValue = balanceNumber * priceData.priceUSD;

        tokenValues.push({
          symbol: holding.symbol,
          balance: balanceNumber,
          price: priceData.priceUSD,
          value: tokenValue,
        });

        totalValue += tokenValue;
      }
    }

    return {
      totalValue,
      tokenValues,
      isLoading: anyPriceLoading,
    };
  }, [tokenHoldings, tokenPrices, holdingsLoading, holdingsError, isDemoMode]);

  useEffect(() => {
    if (!portfolioCalculation.isLoading && portfolioCalculation.totalValue > 0) {
      // For demo purposes, simulate previous day value (95-105% of current)
      if (previousValue === null) {
        const randomMultiplier = 0.95 + Math.random() * 0.1; // 95% to 105%
        setPreviousValue(portfolioCalculation.totalValue * randomMultiplier);
      }
    }
  }, [portfolioCalculation.totalValue, portfolioCalculation.isLoading, previousValue]);

  const dailyChange = useMemo(() => {
    if (previousValue === null || portfolioCalculation.totalValue === 0) {
      return { change: 0, changePercent: 0 };
    }

    const change = portfolioCalculation.totalValue - previousValue;
    const changePercent = (change / previousValue) * 100;

    return { change, changePercent };
  }, [portfolioCalculation.totalValue, previousValue]);

  return {
    totalValue: portfolioCalculation.totalValue,
    dailyChange: dailyChange.change,
    dailyChangePercent: dailyChange.changePercent,
    isLoading: portfolioCalculation.isLoading,
    error: portfolioCalculation.error,
  };
};
