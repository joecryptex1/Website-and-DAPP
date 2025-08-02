"use client";

import { useState, useEffect } from "react";
import { useAccount, useDisconnect } from "wagmi";
import { Button, Card } from "@cryptex/ui";
import WalletModal from "./WalletModal";

interface WalletButtonProps {
  className?: string;
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  showStatus?: boolean;
  showWalletInfo?: boolean;
  compact?: boolean;
}

export const WalletButton = ({
  className = "",
  variant = "primary",
  size = "md",
  showStatus = false,
  showWalletInfo = false,
  compact = false,
}: WalletButtonProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  const handleConnect = () => {
    if (isConnected) {
      disconnect();
    } else {
      setIsModalOpen(true);
    }
  };

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const getButtonText = () => {
    if (!isHydrated) return "Loading...";
    if (isConnected && address) return formatAddress(address);
    return "Connect Wallet";
  };

  if (!isHydrated) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <Button disabled variant="secondary" size={size} className="opacity-50 cursor-not-allowed">
          Loading...
        </Button>
      </div>
    );
  }

  return (
    <div className={`flex ${compact ? "items-center gap-2" : "flex-col items-center gap-4"} ${className}`}>
      <div
        className={`flex ${compact ? "items-center gap-2" : "flex-col sm:flex-row gap-4 justify-center items-center"}`}
      >
        <Button
          onClick={handleConnect}
          variant={isConnected ? "secondary" : variant}
          size={size}
          disabled={!isHydrated}
          className="transform hover:scale-105 transition-transform"
        >
          {getButtonText()}
        </Button>

        {showStatus && isConnected && (
          <div className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="hidden sm:inline">Connected</span>
          </div>
        )}
      </div>

      {isConnected && showWalletInfo && address && (
        <Card variant="elevated" className="w-full max-w-md">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Wallet Information</h3>
          <div className="text-left space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Address:</span>
              <span className="font-mono text-sm text-gray-900 dark:text-white">{formatAddress(address)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Status:</span>
              <span className="text-green-600 dark:text-green-400 font-semibold">Connected ✓</span>
            </div>
          </div>
        </Card>
      )}

      <WalletModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
};

export default WalletButton;
