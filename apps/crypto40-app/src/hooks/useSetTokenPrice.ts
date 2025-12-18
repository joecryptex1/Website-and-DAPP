import { useState, useEffect } from "react";
import { usePriceOracle } from "./usePriceOracle";
import { SupportedSetTokens } from "../constants/tokens";

export interface SetTokenPriceData {
  priceOneSetToken: number;
  totalValueLocked: number;
  marketCap: number;
}

// Mock oracle addresses - these should be set in environment variables
const ORACLE_ADDRESSES = {
  [SupportedSetTokens.crypto40]: process.env.NEXT_PUBLIC_CRYPTO40_PRICE_ORACLE_ADDRESS as `0x${string}`,
} as const;

export const useSetTokenPrice = (setToken: SupportedSetTokens) => {
  const [data, setData] = useState<SetTokenPriceData>();
  const [isLoading, setIsLoading] = useState(true);

  const oracleAddress = ORACLE_ADDRESSES[setToken];

  const {
    price: oraclePrice,
    isLoading: isOracleLoading,
    error: oracleError,
    isStale: isOracleStale,
  } = usePriceOracle(oracleAddress);

  useEffect(() => {
    if (oracleAddress && !isOracleLoading) {
      if (oraclePrice > 0) {
        // Use real oracle price - no caching, always fresh data
        const realData: SetTokenPriceData = {
          priceOneSetToken: oraclePrice,
          totalValueLocked: Math.random() * 10000000, // TODO: Get from reserves oracle
          marketCap: Math.random() * 50000000, // TODO: Calculate from price and supply
        };
        setData(realData);
        setIsLoading(false);
      } else if (oracleError) {
        // Oracle failed, use mock data as fallback
        const mockData: SetTokenPriceData = {
          priceOneSetToken: setToken === SupportedSetTokens.crypto40 ? 125.5 : 89.75,
          totalValueLocked: Math.random() * 10000000,
          marketCap: Math.random() * 50000000,
        };
        setData(mockData);
        setIsLoading(false);
      }
    } else if (!oracleAddress) {
      // No oracle address configured, use mock data
      console.warn("[useSetTokenPrice] No oracle address configured for:", setToken);
      const timer = setTimeout(() => {
        const mockData: SetTokenPriceData = {
          priceOneSetToken: setToken === SupportedSetTokens.crypto40 ? 125.5 : 89.75,
          totalValueLocked: Math.random() * 10000000,
          marketCap: Math.random() * 50000000,
        };
        setData(mockData);
        setIsLoading(false);
      }, 1500);

      return () => clearTimeout(timer);
    }
  }, [setToken, oracleAddress, oraclePrice, isOracleLoading, oracleError]);

  return {
    data,
    isLoading,
    isStale: isOracleStale,
    hasOracleError: !!oracleError,
  };
};
