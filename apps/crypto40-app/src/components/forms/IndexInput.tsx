"use client";

import { formatUnits } from "viem";
import { Button } from "@cryptex/ui";
import { useCrypto40Context } from "../../contexts/crypto40Context";
import { SetTokenMetadata } from "../../constants/tokens";
import { isNumbersOnly, formatCurrency } from "../../utils/validation";
import { SmartFormatter } from "../../utils/bigint";
import { useEffect, useState } from "react";
import { useTokenBalance } from "../../hooks/useTokenBalance";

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
}: IndexInputProps) => {
  const [isClientReady, setIsClientReady] = useState(false);
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  const { selectedSetToken, userCurrentSetToken } = useCrypto40Context();
  const { data: tokensBalances } = useTokenBalance();
  const setTokenMetadata = SetTokenMetadata[selectedSetToken];

  const currentPrice = priceOneSetToken;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    if (isNumbersOnly(newValue) || newValue === "") {
      onChange(newValue);
    }
  };

  const handleMaxClick = () => {
    if (isDemoMode && tokensBalances) {
      onSetMaxAmount(BigInt(tokensBalances[selectedSetToken]?.balance || 0));
    } else if (!isDemoMode && userCurrentSetToken) {
      onSetMaxAmount(userCurrentSetToken.balance);
    }
  };

  const calculateUSDValue = () => {
    const numValue = parseFloat(value || "0");
    return numValue * currentPrice;
  };

  const BalanceDisplay = ({ balance, decimals }: { balance: bigint; decimals: number }) => {
    const formattedBalance = isDemoMode
      ? SmartFormatter.formatForDisplay(balance, decimals, true)
      : (() => {
          const formatted = formatUnits(balance, decimals);
          const [whole, decimal = ""] = formatted.split(".");
          const cleanedDecimal = decimal.replace(/0+$/, "");
          return cleanedDecimal ? `${whole}.${cleanedDecimal}` : whole;
        })();

    // Add comma formatting
    const num = parseFloat(formattedBalance);
    const formattedWithCommas = isNaN(num)
      ? formattedBalance
      : num.toLocaleString(undefined, {
          style: "decimal",
          minimumFractionDigits: 0,
          maximumFractionDigits: 2,
        });

    return (
      <span suppressHydrationWarning className="text-xs text-gray-500 dark:text-gray-400">
        {formattedWithCommas} CRYPTEX40
      </span>
    );
  };

  useEffect(() => {
    setIsClientReady(true);
  }, []);

  // Get the current balance based on mode
  const currentBalance = isDemoMode
    ? tokensBalances?.[selectedSetToken]?.balance || BigInt(0)
    : userCurrentSetToken?.balance || BigInt(0);

  return (
    isClientReady && (
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <label htmlFor={controlId} className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {title}
          </label>
        </div>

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
              className={`w-[60%] px-4 py-5 border border-r-0 border-gray-300 dark:border-gray-600 rounded-l-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${inputClassName} ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
            />
            <div className="relative w-[40%]">
              <div className="h-full w-full border border-l-0 border-gray-300 dark:border-gray-600 rounded-r-lg bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white">
                <div className="flex flex-col items-end gap-2 py-3 px-6">
                  <div className="flex items-center gap-2">
                    <img src={setTokenMetadata.icon} alt={setTokenMetadata.symbol} className="w-6 h-6" />
                  </div>
                  <div className="flex items-center gap-2 text-right">
                    {!isIssuing && currentBalance > BigInt(0) && (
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
                    <BalanceDisplay balance={currentBalance} decimals={setTokenMetadata.decimals} />
                  </div>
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
