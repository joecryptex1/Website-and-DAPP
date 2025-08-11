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

export const usePriceOracle = (oracleAddress?: `0x${string}`) => {
  const [data, setData] = useState<PriceOracleData>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<PriceOracleError | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [staleData, setStaleData] = useState<PriceOracleData>();
  const [forceRefreshCount, setForceRefreshCount] = useState(0);

  // Use ref to avoid including current data in dependencies
  const currentDataRef = useRef<PriceOracleData>();
  currentDataRef.current = data;

  // Read the latest price data
  const {
    data: priceData,
    isLoading: isPriceLoading,
    error: priceError,
    refetch: refetchPrice,
  } = useReadContract({
    address: oracleAddress,
    abi: MockPriceOracleABI,
    functionName: "getLatestRoundData",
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
  });

  // Stable retry function
  const retry = useCallback(async () => {
    return new Promise<void>((resolve, reject) => {
      setRetryCount((prev) => {
        if (prev < 3) {
          setError(null);
          // Trigger force refresh to ensure UI updates even with same price
          setForceRefreshCount((count) => count + 1);
          Promise.all([refetchPrice(), refetchDecimals()])
            .then(() => {
              // Reset retry count on successful refresh
              setRetryCount(0);
              setIsLoading(false);
              resolve();
            })
            .catch((err) => {
              console.warn(`Oracle retry ${prev + 1} failed:`, err);
              reject(err);
            });
          return prev + 1;
        } else {
          reject(new Error("Max retry attempts reached"));
          return prev;
        }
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
        setRetryCount(0);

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
      setError({
        message: errorMessage,
        timestamp: Date.now(),
      });

      // Auto-retry after 2 seconds if we haven't exceeded retry limit
      if (retryCount < 3) {
        const timeoutId = setTimeout(() => {
          retry();
        }, 2000);
        return () => clearTimeout(timeoutId);
      }
    }
  }, [priceError, decimalsError, retryCount, retry]);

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
