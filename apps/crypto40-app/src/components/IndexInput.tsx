"use client";

import { formatUnits } from "viem";
import { Button } from "@cryptex/ui";
import { useCrypto40Context } from "../contexts/crypto40Context";
import { SetTokenMetadata } from "../constants/tokens";
import { isNumbersOnly, formatCurrency } from "../utils/validation";
import { useEffect, useState } from "react";
import { usePriceOracle } from "../hooks/usePriceOracle";

export interface IndexInputProps {
  controlId: string;
  value: string;
  title: string;
  priceOneSetToken: number;
  onFocus: () => void;
  onBlur: () => void;
  onChange: (value: string) => void;
  onSetMaxAmount: (amount: bigint) => void;
  isIssuing: boolean;
  inputClassName?: string;
  disabled?: boolean;
  oracleAddress?: `0x${string}`;
}

export const IndexInput = ({
  controlId,
  value,
  title,
  priceOneSetToken,
  onFocus,
  onBlur,
  onChange,
  onSetMaxAmount,
  isIssuing,
  inputClassName = "",
  disabled = false,
  oracleAddress,
}: IndexInputProps) => {
  const [isClientReady, setIsClientReady] = useState(false);

  const { selectedSetToken, userCurrentSetToken } = useCrypto40Context();
  const setTokenMetadata = SetTokenMetadata[selectedSetToken];

  // Get real-time price from oracle
  const { price: oraclePrice, isLoading: isOracleLoading } = usePriceOracle(oracleAddress);

  // Use oracle price if available, otherwise fall back to prop
  const currentPrice = oraclePrice > 0 ? oraclePrice : priceOneSetToken;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    if (isNumbersOnly(newValue) || newValue === "") {
      onChange(newValue);
    }
  };

  const handleMaxClick = () => {
    if (userCurrentSetToken) {
      onSetMaxAmount(userCurrentSetToken.balance);
    }
  };

  const formatBalance = (balance: bigint) => {
    const formatted = formatUnits(balance, setTokenMetadata.decimals);
    return parseFloat(formatted).toFixed(4);
  };

  console.log(formatBalance);

  const calculateUSDValue = () => {
    const numValue = parseFloat(value || "0");
    return numValue * currentPrice;
  };

  const BalanceDisplay = ({ balance, decimals }: { balance: bigint; decimals: number }) => {
    return (
      <span suppressHydrationWarning className="text-xs text-gray-500 dark:text-gray-400">
        Balance: {formatUnits(balance, decimals).split(".")[0]}
      </span>
    );
  };

  useEffect(() => {
    setIsClientReady(true);
  }, []);

  return (
    isClientReady && (
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <label htmlFor={controlId} className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {title}
          </label>
        </div>

        {/* Oracle Price Display */}
        {oracleAddress && (
          <div className="text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 px-3 py-2 rounded-md">
            {isOracleLoading ? (
              <span>Loading price from oracle...</span>
            ) : (
              <span>
                Oracle Price: <span className="font-semibold">${currentPrice.toFixed(2)}</span>
                {oraclePrice > 0 && oraclePrice !== priceOneSetToken && (
                  <span className="text-blue-600 dark:text-blue-400 ml-2">(Updated from oracle)</span>
                )}
              </span>
            )}
          </div>
        )}

        <div className="relative">
          <div className="flex">
            <input
              id={controlId}
              type="text"
              value={value}
              onChange={handleInputChange}
              onFocus={onFocus}
              onBlur={onBlur}
              disabled={disabled}
              placeholder="0.00"
              className={`flex-1 px-4 py-5 border border-r-0 border-gray-300 dark:border-gray-600 rounded-l-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${inputClassName} ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
            />
            <div className="relative">
              <div className="h-full w-[180px] border border-l-0 border-gray-300 dark:border-gray-600 rounded-r-lg bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white">
                <div className="flex flex-col items-end gap-2 py-3 px-6">
                  <div className="flex items-center gap-2">
                    <img src={setTokenMetadata.icon} alt={setTokenMetadata.symbol} className="w-10 h-10" />
                  </div>
                  {userCurrentSetToken && (
                    <div className="flex items-center gap-2 text-right">
                      {!isIssuing && userCurrentSetToken.balance > BigInt(0) && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMaxClick();
                          }}
                          className="text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 py-0 h-5"
                        >
                          MAX
                        </Button>
                      )}
                      <BalanceDisplay balance={userCurrentSetToken.balance} decimals={setTokenMetadata.decimals} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* USD Value Display */}
        {value && currentPrice > 0 && (
          <div className="text-sm text-gray-500 dark:text-gray-400">≈ {formatCurrency(calculateUSDValue())}</div>
        )}
      </div>
    )
  );
};
