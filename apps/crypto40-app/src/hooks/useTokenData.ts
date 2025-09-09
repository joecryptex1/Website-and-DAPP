import { useState, useEffect, useCallback } from "react";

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

  const fetchTokenData = useCallback(async () => {
    if (!tokenAddress || !enabled) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/token-data?tokenAddress=${encodeURIComponent(tokenAddress)}`);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch token data");
      }

      const tokenData: TokenData = await response.json();
      setData(tokenData);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error occurred";
      setError(errorMessage);
      console.error("Error fetching token data:", err);
    } finally {
      setIsLoading(false);
    }
  }, [tokenAddress, enabled]);

  useEffect(() => {
    fetchTokenData();
  }, [fetchTokenData]);

  const retry = useCallback(() => {
    fetchTokenData();
  }, [fetchTokenData]);

  return {
    data,
    isLoading,
    error,
    retry,
  };
};
