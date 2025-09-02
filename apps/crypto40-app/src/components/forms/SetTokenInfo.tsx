"use client";

import { useCrypto40Context } from "../../contexts/crypto40Context";
import { useSetTokenPrice } from "../../hooks/useSetTokenPrice";
import { SetTokenMetadata } from "../../constants/tokens";
import { TYPOGRAPHY_STYLES } from "../../constants/styles";

export const SetTokenInfo = () => {
  const { selectedSetToken } = useCrypto40Context();
  const { data: setTokenPriceData } = useSetTokenPrice(selectedSetToken);
  const setTokenMetadata = SetTokenMetadata[selectedSetToken];

  // Utility function for number formatting
  const formatNumber = (value: number, maxDecimals = 6): string => {
    const fixed = value.toFixed(maxDecimals);
    const trimmed = fixed.replace(/\.?0+$/, "");
    return trimmed;
  };

  return (
    <div className="space-y-6">
      <div className="text-center mt-6">
        <img src={setTokenMetadata.icon} alt={setTokenMetadata.symbol} className="w-16 h-16 mx-auto mb-4" />
        <h2 className={TYPOGRAPHY_STYLES.h2}>{setTokenMetadata.name}</h2>
        <p className={TYPOGRAPHY_STYLES.status}>{setTokenMetadata.symbol}</p>
      </div>

      {setTokenPriceData && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <div className={TYPOGRAPHY_STYLES.status}>Price</div>
            <div className={TYPOGRAPHY_STYLES.value}>${formatNumber(setTokenPriceData.priceOneSetToken)}</div>
          </div>
          <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <div className={TYPOGRAPHY_STYLES.status}>Market Cap</div>
            <div className={TYPOGRAPHY_STYLES.value}>${formatNumber(setTokenPriceData.marketCap / 1000000, 1)}M</div>
          </div>
          <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <div className={TYPOGRAPHY_STYLES.status}>TVL</div>
            <div className={TYPOGRAPHY_STYLES.value}>
              ${formatNumber(setTokenPriceData.totalValueLocked / 1000000, 1)}M
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
