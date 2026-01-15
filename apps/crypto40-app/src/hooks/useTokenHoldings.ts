"use client";

import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { useMulticallData } from "./useMulticallData";
import { TokenMetadata, SetTokenMetadata, SupportedTokens, SupportedSetTokens } from "../constants/tokens";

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
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  const { crypto40, usdc, isLoading: multicallLoading, refetch } = useMulticallData();

  // These are for demo mode, state vars for db queries
  const [holdings, setHoldings] = useState<TokenBalance[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDatabaseHoldings = async () => {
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
      console.log("Token holdings (database):", data);
      setHoldings(data.balances || []);
    } catch (err) {
      console.error("Error fetching token holdings:", err);
      setError(err instanceof Error ? err.message : "Failed to fetch holdings");
      setHoldings([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Get on-chain holdings from multicall data
  const getOnChainHoldings = (): TokenBalance[] => {
    if (!address) {
      return [];
    }

    return [
      {
        tokenAddress: SetTokenMetadata[SupportedSetTokens.crypto40].token,
        balance: crypto40.balanceRaw?.toString() || "0",
        allowance: crypto40.allowanceRaw?.toString() || "0",
      },
      {
        tokenAddress: TokenMetadata[SupportedTokens.usdc].address,
        balance: usdc.balanceRaw?.toString() || "0",
        allowance: usdc.allowanceRaw?.toString() || "0",
      },
    ];
  };

  const refreshHoldings = () => {
    if (isDemoMode) {
      fetchDatabaseHoldings();
    } else {
      refetch();
    }
  };

  // Fetch database holdings in demo mode
  useEffect(() => {
    if (isDemoMode && address) {
      fetchDatabaseHoldings();
    } else if (!isDemoMode && !address) {
      setHoldings([]);
    }
  }, [address, isDemoMode]);

  // Update holdings from multicall data in on-chain mode
  useEffect(() => {
    if (!isDemoMode && address && !multicallLoading) {
      const onChainHoldings = getOnChainHoldings();
      console.log("Token holdings (on-chain via multicall):", onChainHoldings);
      setHoldings(onChainHoldings);
      setError(null);
    }
  }, [address, isDemoMode, crypto40.balanceRaw, usdc.balanceRaw, multicallLoading]);

  return {
    holdings,
    isLoading: isDemoMode ? isLoading : multicallLoading,
    error,
    refreshHoldings,
  };
};
