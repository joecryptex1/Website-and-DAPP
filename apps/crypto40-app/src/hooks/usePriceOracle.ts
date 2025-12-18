import { useState, useEffect, useCallback, useRef } from "react";
import { useReadContract } from "wagmi";
import { MockPriceOracleABI } from "../lib/abis";

export interface PriceOracleData {
  price: number;
  decimals: number;
  formattedPrice: number;
}

interface PriceOracleError {
  message: string;
  timestamp: number;
}

// Get chain ID from environment
const getConfiguredChainId = (): number => {
  const chainIdStr = process.env.NEXT_PUBLIC_CHAIN_ID;
  // Default to Arbitrum Sepolia (421614)
  return chainIdStr ? parseInt(chainIdStr, 10) : 421614;
};

export const usePriceOracle = (oracleAddress?: `0x${string}`) => {
  const [data, setData] = useState<PriceOracleData>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<PriceOracleError | null>(null);
  const [staleData, setStaleData] = useState<PriceOracleData>();
  const [forceRefreshCount, setForceRefreshCount] = useState(0);

  // Use ref to avoid including current data in dependencies
  const currentDataRef = useRef<PriceOracleData>();
  currentDataRef.current = data;

  const configuredChainId = getConfiguredChainId();

  const {
    data: priceData,
    isLoading: isPriceLoading,
    error: priceError,
    refetch: refetchPrice,
  } = useReadContract({
    address: oracleAddress,
    abi: MockPriceOracleABI,
    functionName: "getLatestRoundData",
    chainId: configuredChainId,
    query: {
      enabled: !!oracleAddress,
    },
  });

  // Read the decimals
  const {
    data: decimalsData,
    isLoading: isDecimalsLoading,
    error: decimalsError,
    refetch: refetchDecimals,
  } = useReadContract({
    address: oracleAddress,
    abi: MockPriceOracleABI,
    functionName: "decimals",
    chainId: configuredChainId,
    query: {
      enabled: !!oracleAddress,
    },
  });

  // Stable retry function
  const retry = useCallback(async () => {
    return new Promise<void>((resolve, reject) => {
      setError(null);
      // Trigger force refresh to ensure UI updates even with same price
      setForceRefreshCount((count) => count + 1);
      Promise.all([refetchPrice(), refetchDecimals()])
        .then(() => {
          setIsLoading(false);
          resolve();
        })
        .catch((err) => {
          console.warn("Oracle retry failed:", err);
          reject(err);
        });
    });
  }, [refetchPrice, refetchDecimals]);

  // Handle successful data processing
  useEffect(() => {
    if (priceData !== undefined && decimalsData !== undefined && oracleAddress) {
      const price = Number(priceData);
      const decimals = Number(decimalsData);
      const formattedPrice = price / Math.pow(10, decimals);

      const newData: PriceOracleData = {
        price,
        decimals,
        formattedPrice,
      };

      // Update if price changed OR if this is a forced refresh
      const currentData = currentDataRef.current;
      if (!currentData || currentData.formattedPrice !== formattedPrice || forceRefreshCount > 0) {
        // Store current data as stale data before updating
        if (currentData) {
          setStaleData(currentData);
        }

        setData(newData);
        setIsLoading(false);
        setError(null);

        // Reset force refresh counter after successful update
        if (forceRefreshCount > 0) {
          setForceRefreshCount(0);
        }
      }
    }
  }, [priceData, decimalsData, oracleAddress, forceRefreshCount]);

  // Handle errors and retries
  useEffect(() => {
    if (priceError || decimalsError) {
      const errorMessage = priceError?.message || decimalsError?.message || "Oracle request failed";

      console.error("[usePriceOracle] Oracle error detected:", {
        oracleAddress,
        priceError: priceError
          ? {
              message: priceError.message,
              name: priceError.name,
              cause: priceError.cause,
            }
          : null,
        decimalsError: decimalsError
          ? {
              message: decimalsError.message,
              name: decimalsError.name,
              cause: decimalsError.cause,
            }
          : null,
      });

      setError({
        message: errorMessage,
        timestamp: Date.now(),
      });
    }
  }, [priceError, decimalsError, oracleAddress]);

  const isLoadingOverall = isPriceLoading || isDecimalsLoading || isLoading;

  return {
    data,
    staleData,
    error,
    isLoading: isLoadingOverall,
    price: data?.formattedPrice || staleData?.formattedPrice || 0,
    rawPrice: data?.price || staleData?.price || 0,
    decimals: data?.decimals || staleData?.decimals || 0,
    retry,
    isStale: !!staleData && !data,
  };
};
