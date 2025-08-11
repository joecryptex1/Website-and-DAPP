import { useState, useEffect } from "react";
import { SupportedSetTokens } from "../constants/tokens";
import { usePriceOracle } from "./usePriceOracle";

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
  const { price: oraclePrice, isLoading: isOracleLoading } = usePriceOracle(oracleAddress);

  useEffect(() => {
    if (oracleAddress && !isOracleLoading) {
      if (oraclePrice > 0) {
        // Use real oracle price
        const realData: SetTokenPriceData = {
          priceOneSetToken: oraclePrice,
          totalValueLocked: Math.random() * 10000000, // TODO: Get from reserves oracle
          marketCap: Math.random() * 50000000, // TODO: Calculate from price and supply
        };
        setData(realData);
        setIsLoading(false);
      } else {
        // Fallback to mock data if oracle fails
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
  }, [setToken, oracleAddress, oraclePrice, isOracleLoading]);

  return { data, isLoading };
};
