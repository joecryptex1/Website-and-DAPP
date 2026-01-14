import { useEffect, useRef } from "react";
import { useAccount } from "wagmi";

const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const useWalletTracking = () => {
  const { address, isConnected } = useAccount();
  const previousAddress = useRef<string | undefined>();
  const hasTrackedConnection = useRef<boolean>(false);

  useEffect(() => {
    if (!isDemoMode) return;

    const isNewConnection =
      isConnected && address && (previousAddress.current !== address || !hasTrackedConnection.current);

    if (isNewConnection) {
      trackWalletConnection(address);
      hasTrackedConnection.current = true;
    }

    if (!isConnected) {
      hasTrackedConnection.current = false;
    }

    previousAddress.current = address;
  }, [address, isConnected]);

  const trackWalletConnection = async (userAddress: string) => {
    if (!isDemoMode) return;

    try {
      const response = await fetch("/api/bank", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userAddress,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to track wallet connection");
      }

      const bankRecord = await response.json();

      return bankRecord;
    } catch (error) {
      console.error("Error tracking wallet connection:", error);
    }
  };

  return {
    trackWalletConnection,
    isTracking: isDemoMode ? hasTrackedConnection.current : false,
  };
};
