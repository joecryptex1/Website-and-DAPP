"use client";

import { useTotalPortfolioValue } from "../hooks/useTotalPortfolioValue";

export default function PortfolioSummaryCard() {
  const { totalValue, isLoading, error } = useTotalPortfolioValue();

  if (isLoading) {
    return (
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
        <div className="space-y-4">
          <div>
            <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-32 animate-pulse mb-2"></div>
            <div className="h-8 bg-gray-300 dark:bg-gray-600 rounded w-40 animate-pulse"></div>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-20 animate-pulse"></div>
            <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-16 animate-pulse"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-6 border border-red-200 dark:border-red-800">
        <div className="flex items-center gap-3">
          <svg className="w-6 h-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <div>
            <h3 className="text-lg font-semibold text-red-900 dark:text-red-100">Portfolio Error</h3>
            <p className="text-red-700 dark:text-red-300 text-sm">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  // Static values for demo
  const dailyChangePercent = 3.05;
  const dailyChange = (totalValue * dailyChangePercent) / 100;
  const isPositiveChange = true;

  const formattedTotalValue = totalValue.toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const formattedDailyChange = Math.abs(dailyChange).toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const formattedChangePercent = dailyChangePercent.toFixed(2);

  return (
    <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Total Portfolio Value</h3>
          <div className="text-3xl font-bold text-gray-900 dark:text-white">{formattedTotalValue}</div>
        </div>

        {totalValue > 0 && (
          <div className="flex items-center gap-2">
            <div
              className={`flex items-center gap-1 ${
                isPositiveChange ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
              }`}
            >
              <svg
                className={`w-4 h-4 transform ${isPositiveChange ? "rotate-0" : "rotate-180"}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
              </svg>

              <span className="font-semibold">
                {isPositiveChange ? "+" : "-"}
                {formattedDailyChange}
              </span>

              <span className="font-medium">
                ({isPositiveChange ? "+" : "-"}
                {formattedChangePercent}%)
              </span>
            </div>

            <span className="text-sm text-gray-500 dark:text-gray-400">24h</span>
          </div>
        )}

        {/* Empty State */}
        {totalValue === 0 && (
          <div className="text-center py-4">
            <div className="text-gray-500 dark:text-gray-400 text-sm">
              Connect your wallet and add tokens to see your portfolio value
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
