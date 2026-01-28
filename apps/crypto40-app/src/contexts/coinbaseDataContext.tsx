"use client";

import { createContext, useContext, useState, useEffect, useCallback, ReactNode, useRef } from "react";
import assetAllocation from "@/constants/assetAllocation.json";

const TOP_ASSETS_COUNT = 40;
const topAssets = assetAllocation.assets.slice(0, TOP_ASSETS_COUNT);
const TOP_COINBASE_TICKERS = topAssets.map((asset) => asset.coinbaseId);

const POLLING_INTERVAL = 3000;
const SORTED_TICKERS = [...TOP_COINBASE_TICKERS].sort().join(",");

export interface CoinbasePrice {
  ticker: string;
  usd: number;
}

export interface CoinbaseDataResult {
  prices: Record<string, CoinbasePrice | null>;
  timestamp: string;
  source: string;
}

interface CoinbaseDataContextValue {
  data: CoinbaseDataResult | null;
  isLoading: boolean;
  error: string | null;
  getPrice: (ticker: string) => number | null;
  retry: () => void;
  lastUpdated: Date | null;
  subscribe: () => void;
  unsubscribe: () => void;
}

const CoinbaseDataContext = createContext<CoinbaseDataContextValue | undefined>(undefined);

/**
 * Hook to access market data with automatic subscription.
 * Polling only occurs when at least one component is subscribed.
 * Components automatically subscribe on mount and unsubscribe on unmount.
 */
export const useCoinbaseDataContext = () => {
  const context = useContext(CoinbaseDataContext);
  if (context === undefined) {
    throw new Error("useCoinbaseDataContext must be used within a CoinbaseDataProvider");
  }

  const { subscribe, unsubscribe, ...rest } = context;

  useEffect(() => {
    subscribe();
    return () => unsubscribe();
  }, [subscribe, unsubscribe]);

  return rest;
};

/**
 * Hook to access market data with manual subscription control.
 * Usefull if we want to control exactly when polling starts/stops,
 * e.g., only when a collapsible section is expanded.
 *
 * @param isActive - When true, subscribes to data polling. When false, unsubscribes.
 */
export const useCoinbaseDataContextManual = (isActive: boolean) => {
  const context = useContext(CoinbaseDataContext);
  if (context === undefined) {
    throw new Error("useCoinbaseDataContextManual must be used within a CoinbaseDataProvider");
  }

  const { subscribe, unsubscribe, ...rest } = context;

  useEffect(() => {
    if (isActive) {
      subscribe();
      return () => unsubscribe();
    }
  }, [isActive, subscribe, unsubscribe]);

  return rest;
};

export const CoinbaseDataProvider = ({ children }: { children: ReactNode }) => {
  const [data, setData] = useState<CoinbaseDataResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [subscriberCount, setSubscriberCount] = useState(0);

  const isFetching = useRef(false);
  const hasInitialData = useRef(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchData = useCallback(async () => {
    if (isFetching.current) return;

    isFetching.current = true;
    if (!hasInitialData.current) {
      setIsLoading(true);
    }
    setError(null);

    try {
      const response = await fetch(`/api/coinbase?tickers=${SORTED_TICKERS}`);
      if (!response.ok) {
        throw new Error("Failed to fetch coin data from Coinbase");
      }
      const jsonData: CoinbaseDataResult = await response.json();
      setData(jsonData);
      setLastUpdated(new Date());
      hasInitialData.current = true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
      console.error("Error fetching coin data from Coinbase:", err);
    } finally {
      setIsLoading(false);
      isFetching.current = false;
    }
  }, []);

  useEffect(() => {
    if (subscriberCount > 0) {
      fetchData();

      intervalRef.current = setInterval(fetchData, POLLING_INTERVAL);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [subscriberCount, fetchData]);

  const subscribe = useCallback(() => {
    setSubscriberCount((prev) => prev + 1);
  }, []);

  const unsubscribe = useCallback(() => {
    setSubscriberCount((prev) => Math.max(0, prev - 1));
  }, []);

  const retry = useCallback(() => {
    fetchData();
  }, [fetchData]);

  const getPrice = useCallback(
    (ticker: string): number | null => {
      return data?.prices[ticker.toUpperCase()]?.usd ?? null;
    },
    [data],
  );

  return (
    <CoinbaseDataContext.Provider
      value={{
        data,
        isLoading,
        error,
        getPrice,
        retry,
        lastUpdated,
        subscribe,
        unsubscribe,
      }}
    >
      {children}
    </CoinbaseDataContext.Provider>
  );
};
