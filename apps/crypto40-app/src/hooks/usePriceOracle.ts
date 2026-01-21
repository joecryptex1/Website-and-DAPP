import { useCallback } from "react";
import { useMulticallData } from "./useMulticallData";

export interface PriceOracleData {
  price: number;
  decimals: number;
  formattedPrice: number;
}

/**
 * Hook to get price from the oracle contract
 */
export const usePriceOracle = () => {
  const { oracle, isLoading, isError, error, refetch } = useMulticallData();

  // Stable retry function that triggers multicall refetch
  const retry = useCallback(async () => {
    return refetch();
  }, [refetch]);

  return {
    data: {
      price: Number(oracle.rawPrice),
      decimals: oracle.decimals,
      formattedPrice: oracle.formattedPrice,
    } as PriceOracleData,
    staleData: undefined,
    error: isError
      ? {
          message: error?.message || "Oracle request failed",
          timestamp: Date.now(),
        }
      : null,
    isLoading,
    price: oracle.formattedPrice,
    rawPrice: oracle.rawPrice,
    decimals: oracle.decimals,
    retry,
    isStale: false,
  };
};
