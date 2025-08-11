"use client";

import { usePriceOracle } from "../hooks/usePriceOracle";
import { useCrypto40Context } from "../contexts/crypto40Context";
import { SetTokenMetadata } from "../constants/tokens";

export interface TokenPriceIndexProps {
  priceOneSetToken: number;
  oracleAddress?: `0x${string}`;
}

export const TokenPriceIndex = ({ priceOneSetToken, oracleAddress }: TokenPriceIndexProps) => {
  const { selectedSetToken } = useCrypto40Context();
  const setTokenMetadata = SetTokenMetadata[selectedSetToken];

  // Get real-time price from oracle
  const {
    price: oraclePrice,
    isLoading: isOracleLoading,
    error: oracleError,
    retry: retryOracle,
    isStale: isOracleStale,
  } = usePriceOracle(oracleAddress);

  // Use oracle price if available, otherwise fall back to prop
  const currentPrice = oraclePrice > 0 ? oraclePrice : priceOneSetToken;

  return (
    <div className="space-y-2">
      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
        <div className="flex items-center justify-between">
          {/* Left side: Token icon and info */}
          <div className="flex items-center gap-4">
            <img src={setTokenMetadata.icon} alt={setTokenMetadata.symbol} className="w-12 h-12" />
            <div className="flex flex-col">
              <h3 className="font-semibold text-gray-900 dark:text-white text-lg">{setTokenMetadata.symbol}</h3>
              <p className="text-xs text-gray-600 dark:text-gray-400">Cryptex {setTokenMetadata.name}</p>
            </div>
          </div>

          {/* Center: Vertical divider line */}
          <div className="mx-6">
            <div className="w-px h-16 bg-gray-600 dark:bg-gray-600 rounded-full"></div>
          </div>

          {/* Right side: Price display */}
          <div className="text-right">
            {isOracleLoading ? (
              <div className="flex flex-col items-center justify-center h-16 w-24">
                <div className="animate-spin rounded-full h-6 w-6 border-2 border-green-600 border-t-transparent dark:border-green-400 dark:border-t-transparent"></div>
              </div>
            ) : oracleError ? (
              <div className="flex flex-col items-end">
                <span className="text-red-600 dark:text-red-400 text-sm">Oracle Error</span>
                <button onClick={retryOracle} className="text-blue-600 dark:text-blue-400 hover:underline text-xs">
                  Retry
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-end">
                <span className="text-2xl font-bold text-green-600 dark:text-green-400">
                  ${currentPrice.toFixed(2)}
                </span>
                {oracleAddress && oraclePrice > 0 && oraclePrice !== priceOneSetToken && (
                  <span className="text-xs text-blue-600 dark:text-blue-400">
                    {isOracleStale ? "Stale data" : "Live oracle"}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
