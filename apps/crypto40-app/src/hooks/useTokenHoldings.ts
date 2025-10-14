"use client";

import { useState, useEffect } from "react";
import { useAccount } from "wagmi";

interface TokenBalance {
  tokenAddress: string;
  balance: string;
  allowance: string;
}

interface TokenHoldingsResponse {
  balances: TokenBalance[];
}

export const useTokenHoldings = () => {
  const { address } = useAccount();
  const [holdings, setHoldings] = useState<TokenBalance[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchHoldings = async () => {
    if (!address) {
      setHoldings([]);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/bank?address=${address}`);

      if (!response.ok) {
        throw new Error(`Failed to fetch holdings: ${response.statusText}`);
      }

      const data: TokenHoldingsResponse = await response.json();
      console.log("Token holdings:", data);
      setHoldings(data.balances || []);
    } catch (err) {
      console.error("Error fetching token holdings:", err);
      setError(err instanceof Error ? err.message : "Failed to fetch holdings");
      setHoldings([]);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshHoldings = () => {
    fetchHoldings();
  };

  useEffect(() => {
    fetchHoldings();
  }, [address]);

  return {
    holdings,
    isLoading,
    error,
    refreshHoldings,
  };
};
