import { useState, useEffect } from "react";

export interface CoinGeckoData {
  id: string;
  symbol: string;
  name: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number;
  total_volume: number;
  high_24h: number;
  low_24h: number;
  price_change_24h: number;
  price_change_percentage_24h: number;
  market_cap_change_24h: number;
  market_cap_change_percentage_24h: number;
  circulating_supply: number;
  total_supply: number;
  max_supply: number;
  last_updated: string;
}

// Cache object to store the fetched data
const cache: {
  data: CoinGeckoData[] | null;
  timestamp: number;
  coinIds: string;
} = {
  data: null,
  timestamp: 0,
  coinIds: "",
};

// Cache duration in milliseconds (5 minutes)
const CACHE_DURATION = 5 * 60 * 1000;

export const useCoinGeckoData = (coinIds: string[]) => {
  const [data, setData] = useState<CoinGeckoData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const sortedCoinIds = [...coinIds].sort().join(",");
    const now = Date.now();

    if (cache.data && cache.coinIds === sortedCoinIds && now - cache.timestamp < CACHE_DURATION) {
      setData(cache.data);
      setIsLoading(false);
      setError(null);
      return;
    }

    const fetchData = async () => {
      if (!coinIds.length || retryCount > 2) return;

      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/coingecko?ids=${sortedCoinIds}`);
        if (!response.ok) {
          throw new Error("Failed to fetch coin data");
        }
        const jsonData = await response.json();

        // Update cache
        cache.data = jsonData;
        cache.timestamp = now;
        cache.coinIds = sortedCoinIds;

        setData(jsonData);
        setRetryCount(0);
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred");
        console.error("Error fetching coin data:", err);
        setRetryCount((prev) => prev + 1);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [coinIds.join(",")]);

  const retry = () => {
    if (retryCount <= 2) {
      setRetryCount(0);
      cache.timestamp = 0;
    }
  };

  return { data, isLoading, error, retry };
};
