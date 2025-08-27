import { useEffect, useRef } from "react";
import { useAccount } from "wagmi";

export const useWalletTracking = () => {
  const { address, isConnected } = useAccount();
  const previousAddress = useRef<string | undefined>();
  const hasTrackedConnection = useRef<boolean>(false);

  useEffect(() => {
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
    try {
      console.log("Tracking wallet connection for:", userAddress);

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
      console.log("Bank record created/updated:", bankRecord);

      return bankRecord;
    } catch (error) {
      console.error("Error tracking wallet connection:", error);
    }
  };

  return {
    trackWalletConnection,
    isTracking: hasTrackedConnection.current,
  };
};
