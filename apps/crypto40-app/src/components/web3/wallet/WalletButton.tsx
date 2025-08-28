"use client";

import { useState, useEffect } from "react";
import { useAccount, useDisconnect, useChainId, useSwitchChain } from "wagmi";
import { Button, Card } from "@cryptex/ui";
import { WalletModal } from "./WalletModal";
import { ChainSwitcher } from "./ChainSwitcher";
import { useWalletTracking } from "../../../hooks/useWalletTracking";

interface WalletButtonProps {
  className?: string;
  variant?: "primary" | "secondary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  showStatus?: boolean;
  showWalletInfo?: boolean;
  compact?: boolean;
  showChainSwitcher?: boolean;
}

export const WalletButton = ({
  className = "",
  variant = "primary",
  size = "md",
  showStatus = false,
  showWalletInfo = false,
  compact = false,
  showChainSwitcher = true,
}: WalletButtonProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isChainSwitcherOpen, setIsChainSwitcherOpen] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const { address, isConnected, chain } = useAccount();
  const { disconnect } = useDisconnect();
  const chainId = useChainId();
  const { chains } = useSwitchChain();

  useWalletTracking();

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

  const handleChainSwitch = () => {
    setIsChainSwitcherOpen(true);
  };

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const getButtonText = () => {
    if (!isHydrated) return "Loading...";
    if (isConnected && address) return formatAddress(address);
    return "Connect Wallet";
  };

  const isUnsupportedChain = chain && chains && !chains.some((c) => c.id === chain.id);

  if (!isHydrated) {
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <Button disabled variant="secondary" size={size} className="opacity-50 cursor-not-allowed bg-purple-deep">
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
        {isConnected && isUnsupportedChain && (
          <Button
            onClick={handleChainSwitch}
            variant="outline"
            size={size}
            className="border-red-500 text-red-600 hover:bg-red-50 dark:border-red-400 dark:text-red-400 dark:hover:bg-red-900/20 "
          >
            Wrong Network
          </Button>
        )}

        {isConnected && showChainSwitcher && !isUnsupportedChain && chain && (
          <Button onClick={handleChainSwitch} variant="outline" size={size} className="flex items-center gap-2 ">
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span className="hidden sm:inline">{chain.name}</span>
          </Button>
        )}

        {!isUnsupportedChain && (
          <Button
            onClick={handleConnect}
            variant={isConnected ? "secondary" : variant}
            size={size}
            disabled={!isHydrated}
            className="transform hover:scale-105 transition-transform bg-purple-deep hover:bg-purple-vibrant"
          >
            {getButtonText()}
          </Button>
        )}

        {showStatus && isConnected && !isUnsupportedChain && (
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
              <span className="text-gray-600 dark:text-gray-400">Network:</span>
              <span className="text-gray-900 dark:text-white">{chain?.name || "Unknown"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 dark:text-gray-400">Status:</span>
              <span
                className={`font-semibold ${isUnsupportedChain ? "text-red-600 dark:text-red-400" : "text-green-600 dark:text-green-400"}`}
              >
                {isUnsupportedChain ? "Unsupported Network" : "Connected ✓"}
              </span>
            </div>
          </div>
        </Card>
      )}
      <WalletModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
      <ChainSwitcher
        isOpen={isChainSwitcherOpen}
        onClose={() => setIsChainSwitcherOpen(false)}
        currentChainId={chainId}
      />
      {isConnected && (
        <div className=" flex justify-end">
          <Button
            variant="outline"
            size="sm"
            className="text-red-600 border-red-300 hover:bg-red-50 dark:hover:bg-red-900"
            onClick={() => disconnect()}
          >
            Logout
          </Button>
        </div>
      )}
    </div>
  );
};
