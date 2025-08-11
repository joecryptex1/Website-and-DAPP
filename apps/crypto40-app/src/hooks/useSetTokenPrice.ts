import { useState, useEffect, useMemo, useRef } from "react";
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

// Simple cache to avoid unnecessary re-computations
const priceCache = new Map<string, { data: SetTokenPriceData; timestamp: number }>();
const CACHE_DURATION = 30000; // 30 seconds

export const useSetTokenPrice = (setToken: SupportedSetTokens) => {
  const [data, setData] = useState<SetTokenPriceData>();
  const [isLoading, setIsLoading] = useState(true);

  // Use ref to track previous oracle price to avoid unnecessary cache invalidation
  const prevOraclePriceRef = useRef<number>(0);

  const oracleAddress = ORACLE_ADDRESSES[setToken];
  const {
    price: oraclePrice,
    isLoading: isOracleLoading,
    error: oracleError,
    isStale: isOracleStale,
  } = usePriceOracle(oracleAddress);

  // Only update cache key when oracle price actually changes
  const cacheKey = useMemo(() => {
    // Round price to avoid cache misses from tiny fluctuations
    const roundedPrice = Math.round(oraclePrice * 100) / 100;
    if (prevOraclePriceRef.current !== roundedPrice) {
      prevOraclePriceRef.current = roundedPrice;
    }
    return `${setToken}-${prevOraclePriceRef.current}`;
  }, [setToken, oraclePrice]);

  // Check cache with stable key
  const cachedData = useMemo(() => {
    const cached = priceCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }
    return null;
  }, [cacheKey]);

  useEffect(() => {
    // Return cached data if available
    if (cachedData) {
      setData(cachedData);
      setIsLoading(false);
      return;
    }

    if (oracleAddress && !isOracleLoading) {
      if (oraclePrice > 0) {
        // Use real oracle price
        const realData: SetTokenPriceData = {
          priceOneSetToken: oraclePrice,
          totalValueLocked: Math.random() * 10000000, // TODO: Get from reserves oracle
          marketCap: Math.random() * 50000000, // TODO: Calculate from price and supply
        };

        // Cache the data
        priceCache.set(cacheKey, { data: realData, timestamp: Date.now() });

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
  }, [setToken, oracleAddress, oraclePrice, isOracleLoading, oracleError, cachedData, cacheKey]);

  return {
    data,
    isLoading,
    isStale: isOracleStale,
    hasOracleError: !!oracleError,
  };
};
