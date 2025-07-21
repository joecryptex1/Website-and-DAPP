"use client";

import { useState, useEffect } from "react";
import { useAccount, useDisconnect } from "wagmi";
import WalletModal from "./WalletModal";

export default function HomePage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();

  const CONTENT = {
    title: "Crypto40",
    loading: "Loading...",
    connected: "Your wallet is connected! Welcome to Crypto40.",
    disconnected: "Connect your wallet to get started.",
    connectWallet: "Connect a Wallet",
    walletInfo: "Wallet Information",
    status: "Status",
    address: "Address",
    statusConnected: "Connected ✓",
  } as const;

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
    if (!isHydrated) {
      return CONTENT.loading;
    }
    if (isConnected && address) {
      return formatAddress(address);
    }
    return CONTENT.connectWallet;
  };

  if (!isHydrated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
        <div className="container mx-auto px-4 py-16">
          <div className="text-center">
            <h1 className="text-5xl font-bold text-gray-900 dark:text-white mb-6">Crypto40</h1>
            <p className="text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto">Loading...</p>
            <button
              disabled
              className="px-8 py-3 rounded-lg font-semibold text-white bg-gray-400 cursor-not-allowed shadow-lg"
            >
              Loading...
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center">
          <h1 className="text-5xl font-bold text-gray-900 dark:text-white mb-6">Crypto40</h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto">
            {isConnected ? "Your wallet is connected! Welcome to Crypto40." : "Connect your wallet to get started."}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
            <button
              onClick={handleConnect}
              className={`px-8 py-3 rounded-lg font-semibold text-white transition-all duration-200 ${
                isConnected ? "bg-green-600 hover:bg-green-700" : "bg-blue-600 hover:bg-blue-700"
              } shadow-lg hover:shadow-xl transform hover:scale-105`}
            >
              {getButtonText()}
            </button>

            {isConnected && (
              <div className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                Connected
              </div>
            )}
          </div>

          {isConnected && (
            <div className="max-w-md mx-auto p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Wallet Information</h3>
              <div className="text-left space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Address:</span>
                  <span className="font-mono text-sm text-gray-900 dark:text-white">
                    {address && formatAddress(address)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Status:</span>
                  <span className="text-green-600 dark:text-green-400 font-semibold">Connected ✓</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <WalletModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
}
