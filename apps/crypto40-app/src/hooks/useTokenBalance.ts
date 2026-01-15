import { useMemo } from "react";
import { useBankData } from "./useBankData";
import { useMulticallData } from "./useMulticallData";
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
  const { crypto40, usdc, isLoading, refetch } = useMulticallData();

  const normalizedOnChainBalances = useMemo(() => {
    if (isDemoMode) return null;

    const normalized: NormalizedBalances = {
      [SupportedTokens.usdc]: {
        balance: usdc.balanceRaw || BigInt(0),
        allowance: usdc.allowanceRaw || BigInt(0),
      },
      [SupportedSetTokens.crypto40]: {
        balance: crypto40.balanceRaw || BigInt(0),
        allowance: crypto40.allowanceRaw || BigInt(0),
      },
    };

    return normalized;
  }, [isDemoMode, crypto40.balanceRaw, crypto40.allowanceRaw, usdc.balanceRaw, usdc.allowanceRaw]);

  if (isDemoMode) {
    return {
      data: bankBalances.data,
      isLoading: bankBalances.isLoading,
      error: bankBalances.error,
      refetch: bankBalances.refetch,
    };
  }

  return {
    data: normalizedOnChainBalances,
    isLoading,
    error: undefined,
    refetch,
  };
};
