"use client";

import Image from "next/image";
import { SmartFormatter } from "../utils/bigint";
import { useTokenPrice } from "../hooks/useTokenPrice";

interface TokenCardProps {
  icon: string;
  name: string;
  symbol: string;
  balance: string;
  decimals: number;
  isLoading?: boolean;
}

export default function TokenCard({ icon, name, symbol, balance, decimals, isLoading = false }: TokenCardProps) {
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
  const { priceUSD, isLoading: priceLoading } = useTokenPrice(symbol);

  if (isLoading) {
    return (
      <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gray-300 dark:bg-gray-600 rounded-full animate-pulse"></div>
            <div>
              <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-16 animate-pulse"></div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-12 animate-pulse"></div>
          <div className="h-5 bg-gray-300 dark:bg-gray-600 rounded w-20 animate-pulse"></div>
        </div>
      </div>
    );
  }

  let formattedBalance: string;
  let balanceNumber: number;

  if (isDemoMode) {
    balanceNumber = parseFloat(balance || "0");
    formattedBalance = balanceNumber.toLocaleString(undefined, {
      style: "decimal",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
  } else {
    const balanceBigInt = BigInt(balance || "0");
    formattedBalance = SmartFormatter.formatForDisplay(balanceBigInt, decimals, false);
    balanceNumber = parseFloat(formattedBalance) || 0;
  }

  // Calculate total USD value
  const totalUSDValue = balanceNumber * priceUSD;
  const formattedUSDValue = totalUSDValue.toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 transition-colors duration-200">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 relative">
            <Image src={icon} alt={`${name} icon`} fill className="rounded-full object-cover" sizes="32px" />
          </div>
          <div>
            <h3 className="font-medium text-gray-900 dark:text-white text-sm">{symbol}</h3>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-500 dark:text-gray-400">Balance:</div>
        <div className="flex flex-col items-end">
          <div className="text-xl font-semibold text-gray-900 dark:text-white">{formattedBalance}</div>
          {priceLoading ? (
            <div className="h-3 bg-gray-300 dark:bg-gray-600 rounded w-16 animate-pulse mt-1"></div>
          ) : (
            <div className="text-xs text-gray-400 dark:text-gray-500">{formattedUSDValue}</div>
          )}
        </div>
      </div>
    </div>
  );
}
