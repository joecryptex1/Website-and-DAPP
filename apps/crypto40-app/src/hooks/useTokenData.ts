import { useState, useEffect, useCallback } from "react";
import { usePriceOracle } from "./usePriceOracle";

interface TokenData {
  id: string;
  decimals: number;
  oraclePrice: number;
  oracleAddress: string;
  date: string;
  tokenAddress: string;
}

interface UseTokenDataProps {
  tokenAddress?: string;
  enabled: boolean;
}

export const useTokenData = ({ tokenAddress, enabled }: UseTokenDataProps) => {
  const [data, setData] = useState<TokenData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const oracleAddress = process.env.NEXT_PUBLIC_CRYPTO40_PRICE_ORACLE_ADDRESS as `0x${string}`;
  const { price: oraclePrice, decimals: oracleDecimals, isLoading: isOracleLoading } = usePriceOracle(oracleAddress);

  const fetchTokenData = useCallback(async () => {
    if (!tokenAddress || !enabled) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/token-data?tokenAddress=${encodeURIComponent(tokenAddress)}`);
      const responseData = await response.json();

      if (!response.ok) {
        // If no data found, use oracle data as fallback without setting an error
        if (response.status === 404) {
          if (oraclePrice !== undefined && oracleDecimals !== undefined && oracleAddress) {
            setData({
              id: tokenAddress,
              decimals: oracleDecimals,
              oraclePrice: oraclePrice,
              oracleAddress: oracleAddress,
              date: new Date().toISOString(),
              tokenAddress: tokenAddress,
            });
            return;
          }
        }
        // For other errors, throw exception
        throw new Error(responseData.error || "Failed to fetch token data");
      }

      setData(responseData);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error occurred";
      console.error("Error fetching token data:", err);

      // If API fails and we have oracle data, use it as fallback
      if (oraclePrice !== undefined && oracleDecimals !== undefined && oracleAddress) {
        setData({
          id: tokenAddress,
          decimals: oracleDecimals,
          oraclePrice: oraclePrice,
          oracleAddress: oracleAddress,
          date: new Date().toISOString(),
          tokenAddress: tokenAddress,
        });
        setError(null);
      } else {
        setError(errorMessage);
      }
    } finally {
      setIsLoading(false);
    }
  }, [tokenAddress, enabled, oraclePrice, oracleDecimals, oracleAddress]);

  useEffect(() => {
    fetchTokenData();
  }, [fetchTokenData]);

  const retry = useCallback(() => {
    fetchTokenData();
  }, [fetchTokenData]);

  return {
    data,
    isLoading: isLoading || isOracleLoading,
    error,
    retry,
  };
};
