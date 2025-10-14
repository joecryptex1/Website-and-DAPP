"use client";

import { useState } from "react";
import { useSwitchChain } from "wagmi";
import { Card } from "@cryptex/ui";

interface ChainSwitcherProps {
  isOpen: boolean;
  onClose: () => void;
  currentChainId?: number;
}

//Replace with actual logos later, and only list the ones we will support
const getChainIcon = (chainId: number) => {
  switch (chainId) {
    case 1: // Ethereum Mainnet
      return "⟠";
    case 42161: // Arbitrum One
      return "🔵";
    case 421614: // Arbitrum Sepolia
      return "🔷";
    case 137: // Polygon
      return "🟣";
    case 31337: // Anvil/Local
      return "⚒️";
    default:
      return "🔗";
  }
};

const getChainColor = (chainId: number) => {
  switch (chainId) {
    case 1: // Ethereum Mainnet
      return "bg-purple-deep";
    case 42161: // Arbitrum One
      return "bg-purple-deep";
    case 421614: // Arbitrum Sepolia
      return "bg-purple-deep";
    case 137: // Polygon
      return "bg-purple-deep";
    case 31337: // Anvil/Local
      return "bg-gray-500";
    default:
      return "bg-gray-400";
  }
};

export const ChainSwitcher = ({ isOpen, onClose, currentChainId }: ChainSwitcherProps) => {
  const { switchChain, chains, isPending } = useSwitchChain();
  const [switchingTo, setSwitchingTo] = useState<number | null>(null);

  const handleChainSwitch = async (chainId: number) => {
    if (chainId === currentChainId) {
      onClose();
      return;
    }

    try {
      setSwitchingTo(chainId);
      await switchChain({ chainId });
      onClose();
    } catch (error) {
      console.error("Failed to switch chain:", error);
    } finally {
      setSwitchingTo(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card variant="elevated" className="w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Switch Network</h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            ✕
          </button>
        </div>

        <div className="space-y-2">
          {chains.map((chain) => {
            const isCurrentChain = chain.id === currentChainId;
            const isSwitching = switchingTo === chain.id;

            return (
              <button
                key={chain.id}
                onClick={() => handleChainSwitch(chain.id)}
                disabled={isPending || isSwitching}
                className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-all ${
                  isCurrentChain
                    ? "border-purple-deep bg-purple-50 dark:bg-purple-900/20 text-purple-deep dark:text-purple-300"
                    : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-800"
                } ${
                  (isPending || isSwitching) && !isCurrentChain ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
                }`}
              >
                <div className="flex items-center gap-3 flex-1">
                  <div
                    className={`w-8 h-8 rounded-full ${getChainColor(chain.id)} flex items-center justify-center text-white text-sm font-medium`}
                  >
                    {getChainIcon(chain.id)}
                  </div>
                  <div className="text-left">
                    <div className="font-medium text-gray-900 dark:text-white">{chain.name}</div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">Chain ID: {chain.id}</div>
                  </div>
                </div>

                <div className="flex items-center">
                  {isCurrentChain && (
                    <div className="flex items-center gap-1 text-sm text-purple-deep dark:text-purple-vibrant">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span>Connected</span>
                    </div>
                  )}
                  {isSwitching && (
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-purple-deep"></div>
                      <span>Switching...</span>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {chains.length === 0 && (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">No chains available</div>
        )}

        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
          <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
            Switching networks may require approval in your wallet
          </p>
        </div>
      </Card>
    </div>
  );
};
