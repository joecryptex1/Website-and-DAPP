"use client";

import { useConnect, useConnectors } from "wagmi";
import { useState } from "react";

interface WalletModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface WalletOption {
  id: string;
  name: string;
  icon: string;
  description: string;
}

const walletOptions: WalletOption[] = [
  {
    id: "metaMask",
    name: "Browser Extension",
    icon: "🌐",
    description: "Connect using browser extension",
  },
  {
    id: "walletConnect",
    name: "WalletConnect",
    icon: "🔗",
    description: "Scan QR code with any WalletConnect wallet",
  },
  {
    id: "coinbaseWallet",
    name: "Coinbase Wallet",
    icon: "🔵",
    description: "Connect with Coinbase Wallet",
  },
  {
    id: "rainbow",
    name: "Rainbow",
    icon: "🌈",
    description: "Connect with Rainbow Wallet",
  },
  {
    id: "trust",
    name: "Trust Wallet",
    icon: "🛡️",
    description: "Scan QR code with Trust Wallet mobile app",
  },
];

export const WalletModal = ({ isOpen, onClose }: WalletModalProps) => {
  const { connect } = useConnect();
  const connectors = useConnectors();
  const [isConnecting, setIsConnecting] = useState<string | null>(null);

  const handleConnect = async (walletId: string) => {
    try {
      setIsConnecting(walletId);

      // Trust Wallet mobile app works through WalletConnect
      const targetConnectorId = walletId === "trust" ? "walletConnect" : walletId;

      const connector = connectors.find((c) => {
        // Match connector by name or type
        return (
          c.name.toLowerCase().includes(targetConnectorId.toLowerCase()) ||
          c.id.toLowerCase().includes(targetConnectorId.toLowerCase())
        );
      });

      if (connector) {
        await connect({ connector });
        onClose();
      } else {
        console.warn(`Connector for ${walletId} not found`);
      }
    } catch (error) {
      console.error("Failed to connect wallet:", error);
    } finally {
      setIsConnecting(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Connect Wallet</h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 text-2xl"
            >
              ×
            </button>
          </div>

          <div className="space-y-3">
            {walletOptions.map((wallet) => {
              const isLoading = isConnecting === wallet.id;

              // Trust Wallet uses WalletConnect, so check for WalletConnect availability
              const targetConnectorId = wallet.id === "trust" ? "walletConnect" : wallet.id;

              const connector = connectors.find(
                (c) =>
                  c.name.toLowerCase().includes(targetConnectorId.toLowerCase()) ||
                  c.id.toLowerCase().includes(targetConnectorId.toLowerCase()),
              );
              const isAvailable = !!connector;

              return (
                <button
                  key={wallet.id}
                  onClick={() => handleConnect(wallet.id)}
                  disabled={!isAvailable || isLoading}
                  className={`w-full p-4 rounded-lg border-2 transition-all duration-200 text-left ${
                    isAvailable
                      ? "border-gray-200 dark:border-gray-600 hover:border-blue-500 dark:hover:border-blue-400 hover:shadow-md"
                      : "border-gray-100 dark:border-gray-700 opacity-50 cursor-not-allowed"
                  } ${isLoading ? "animate-pulse" : ""}`}
                >
                  <div className="flex items-center space-x-4">
                    <div className="text-3xl">{wallet.icon}</div>
                    <div className="flex-1">
                      <div className="font-semibold text-gray-900 dark:text-white">
                        {wallet.name}
                        {isLoading && (
                          <span className="ml-2 text-sm text-blue-600 dark:text-blue-400">Connecting...</span>
                        )}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {isAvailable ? wallet.description : "Not available"}
                      </div>
                    </div>
                    {isAvailable && <div className="text-gray-400 dark:text-gray-500">→</div>}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">New to Ethereum wallets?</span>
              <button className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium">
                Learn More
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
