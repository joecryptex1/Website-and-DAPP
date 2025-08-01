"use client";

import { useState, useEffect } from "react";
import { useAccount, useDisconnect } from "wagmi";
import { Button } from "@cryptex/ui";
import WalletModal from "./WalletModal";

interface WalletButtonProps {
  className?: string;
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  showStatus?: boolean;
}

export const WalletButton = ({
  className = "",
  variant = "primary",
  size = "md",
  showStatus = false,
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

  return (
    <div className={`flex items-center gap-2 ${className}`}>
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

      <WalletModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
};

export default WalletButton;
