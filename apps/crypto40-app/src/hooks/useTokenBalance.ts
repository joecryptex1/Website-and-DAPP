import { useTokensBalances as useTokensBalancesHook } from "./useTokensBalances";
import { useBankData } from "./useBankData";

export const useTokenBalance = () => {
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
  const tokenBalances = useTokensBalancesHook();
  const bankBalances = useBankData();

  if (isDemoMode) {
    return {
      data: bankBalances.data,
      isLoading: bankBalances.isLoading,
      error: bankBalances.error,
    };
  }

  return {
    data: tokenBalances.data,
    isLoading: tokenBalances.isLoading,
    error: tokenBalances.error,
  };
};
