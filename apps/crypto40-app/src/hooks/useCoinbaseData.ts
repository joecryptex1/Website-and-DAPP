import { useState, useEffect } from "react";

export interface CoinbasePrice {
  ticker: string;
  usd: number;
}

export interface CoinbaseDataResult {
  prices: Record<string, CoinbasePrice | null>;
  timestamp: string;
  source: string;
}

const cache: {
  data: CoinbaseDataResult | null;
  timestamp: number;
  tickers: string;
} = {
  data: null,
  timestamp: 0,
  tickers: "",
};

const CACHE_DURATION = 5 * 60 * 1000;

export const useCoinbaseData = (tickers: string[]) => {
  const [data, setData] = useState<CoinbaseDataResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const upperTickers = tickers.map((t) => t.toUpperCase());
    const sortedTickers = [...upperTickers].sort().join(",");
    const now = Date.now();

    if (cache.data && cache.tickers === sortedTickers && now - cache.timestamp < CACHE_DURATION) {
      setData(cache.data);
      setIsLoading(false);
      setError(null);
      return;
    }

    const fetchData = async () => {
      if (!tickers.length || retryCount > 2) return;

      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/coinbase?tickers=${sortedTickers}`);
        if (!response.ok) {
          throw new Error("Failed to fetch coin data from Coinbase");
        }
        const jsonData: CoinbaseDataResult = await response.json();

        cache.data = jsonData;
        cache.timestamp = now;
        cache.tickers = sortedTickers;

        setData(jsonData);
        setRetryCount(0);
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred");
        console.error("Error fetching coin data from Coinbase:", err);
        setRetryCount((prev) => prev + 1);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [tickers.join(",")]);

  const retry = () => {
    if (retryCount <= 2) {
      setRetryCount(0);
      cache.timestamp = 0;
    }
  };

  const getPrice = (ticker: string): number | null => {
    return data?.prices[ticker.toUpperCase()]?.usd ?? null;
  };

  return {
    data,
    isLoading,
    error,
    retry,
    getPrice,
  };
};
