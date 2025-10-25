"use client";

import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { useOnChainBalances } from "./useContract";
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

  // Get on-chain balances
  const onChainBalances = useOnChainBalances();

  // These are for demo mode, state vars for db queries
  const [holdings, setHoldings] = useState<TokenBalance[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch holdings from database (demo mode)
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

  // Get on-chain holdings - returns raw BigInt strings
  const getOnChainHoldings = () => {
    if (!address) {
      setHoldings([]);
      return;
    }

    setIsLoading(onChainBalances.isLoading);

    if (onChainBalances.isLoading) {
      return;
    }

    // Use balanceRaw for raw BigInt values
    const holdings: TokenBalance[] = [
      {
        tokenAddress: SetTokenMetadata[SupportedSetTokens.crypto40].token,
        balance: onChainBalances.crypto40.balanceRaw?.toString() || "0",
        allowance: onChainBalances.crypto40.allowanceRaw?.toString() || "0",
      },
      {
        tokenAddress: TokenMetadata[SupportedTokens.usdc].address,
        balance: onChainBalances.usdc.balanceRaw?.toString() || "0",
        allowance: onChainBalances.usdc.allowanceRaw?.toString() || "0",
      },
    ];

    console.log("Token holdings (on-chain):", holdings);
    setHoldings(holdings);
    setError(null);
  };

  const refreshHoldings = () => {
    if (isDemoMode) {
      fetchDatabaseHoldings();
    } else {
      onChainBalances.refetchAll();
    }
  };

  // Effect for demo mode: fetch from database
  useEffect(() => {
    if (isDemoMode && address) {
      fetchDatabaseHoldings();
    } else if (!isDemoMode && !address) {
      setHoldings([]);
    }
  }, [address, isDemoMode]);

  // Effect for on-chain mode: update when balances change
  useEffect(() => {
    if (!isDemoMode && address) {
      getOnChainHoldings();
    }
  }, [
    address,
    isDemoMode,
    onChainBalances.crypto40.balanceRaw,
    onChainBalances.usdc.balanceRaw,
    onChainBalances.isLoading,
  ]);

  return {
    holdings,
    isLoading,
    error,
    refreshHoldings,
  };
};
