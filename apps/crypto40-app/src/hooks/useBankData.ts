import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import type { Bank } from "../lib/db";

export const useBankData = (userAddress?: string) => {
  const { address } = useAccount();
  const [bankData, setBankData] = useState<Bank | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Use provided address or current connected address
  const targetAddress = userAddress || address;

  useEffect(() => {
    if (!targetAddress) {
      setBankData(null);
      setError(null);
      return;
    }

    const fetchBankData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/bank?userAddress=${encodeURIComponent(targetAddress)}`);

        if (response.status === 404) {
          // No bank record exists yet - this is normal for new users
          setBankData(null);
          return;
        }

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to fetch bank data");
        }

        const data = await response.json();
        setBankData(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
        setBankData(null);
      } finally {
        setIsLoading(false);
      }
    };

    fetchBankData();
  }, [targetAddress]);

  const refetch = () => {
    if (targetAddress) {
      // Re-trigger the effect by updating a dependency
      setBankData(null);
      setError(null);
    }
  };

  return {
    bankData,
    isLoading,
    error,
    refetch,
    hasRecord: !!bankData,
  };
};
