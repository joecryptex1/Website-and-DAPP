"use client";

import Image from "next/image";
import { SmartFormatter } from "../utils/bigint";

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

  const balanceBigInt = BigInt(balance || "0");
  const formattedBalance = SmartFormatter.formatForDisplay(balanceBigInt, decimals, isDemoMode);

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

      <div className="flex items-center gap-2">
        <div className="text-sm text-gray-500 dark:text-gray-400">Balance:</div>
        <div className="text-xl font-semibold text-gray-900 dark:text-white">{formattedBalance}</div>
      </div>
    </div>
  );
}
