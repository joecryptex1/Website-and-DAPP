import { useMemo } from "react";
import { useBankData } from "./useBankData";
import { useOnChainBalances } from "./useContract";
import { SupportedTokens, SupportedSetTokens } from "../constants/tokens";

interface TokenBalance {
  balance: bigint;
  allowance: bigint;
}

interface NormalizedBalances {
  [key: string]: TokenBalance;
}

export const useTokenBalance = () => {
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
  const bankBalances = useBankData();
  const onChainBalances = useOnChainBalances();

  // Normalize on-chain balances to match the structure of bank balances
  const normalizedOnChainBalances = useMemo(() => {
    if (isDemoMode) return null;

    const normalized: NormalizedBalances = {
      [SupportedTokens.usdc]: {
        balance: onChainBalances.usdc.balanceRaw || BigInt(0),
        allowance: onChainBalances.usdc.allowanceRaw || BigInt(0),
      },
      [SupportedSetTokens.crypto40]: {
        balance: onChainBalances.crypto40.balanceRaw || BigInt(0),
        allowance: onChainBalances.crypto40.allowanceRaw || BigInt(0),
      },
    };

    return normalized;
  }, [isDemoMode, onChainBalances]);

  if (isDemoMode) {
    return {
      data: bankBalances.data,
      isLoading: bankBalances.isLoading,
      error: bankBalances.error,
      refetch: bankBalances.refetch,
    };
  }

  // On-chain mode: return normalized balance data
  return {
    data: normalizedOnChainBalances,
    isLoading: onChainBalances.isLoading,
    error: undefined,
    refetch: onChainBalances.refetchAll,
  };
};
