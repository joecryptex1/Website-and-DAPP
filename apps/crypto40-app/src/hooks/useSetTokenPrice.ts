import { useState, useEffect } from "react";
import { SupportedSetTokens } from "../constants/tokens";

export interface SetTokenPriceData {
  priceOneSetToken: number;
  totalValueLocked: number;
  marketCap: number;
}

export const useSetTokenPrice = (setToken: SupportedSetTokens) => {
  const [data, setData] = useState<SetTokenPriceData>();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Mock price data - in real app you'd fetch from API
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
  }, [setToken]);

  return { data, isLoading };
};
