import { useBankData } from "./useBankData";

export const useTokenBalance = () => {
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  if (isDemoMode) {
    const bankBalances = useBankData();
    return {
      data: bankBalances.data,
      isLoading: bankBalances.isLoading,
      error: bankBalances.error,
      refetch: bankBalances.refetch,
    };
  }

  // If it's not demo mode, return empty structure
  return {
    data: null,
    isLoading: false,
    error: undefined,
    refetch: () => {
      console.log("Refetch called in non-demo mode");
    },
  };
};
