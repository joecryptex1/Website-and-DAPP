"use client";

import { formatUnits } from "viem";
import { Button } from "@cryptex/ui";
import { useCrypto40Context } from "../contexts/crypto40Context";
import { SetTokenMetadata } from "../constants/tokens";
import { isNumbersOnly, formatCurrency } from "../utils/validation";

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
  const { selectedSetToken, userCurrentSetToken } = useCrypto40Context();
  const setTokenMetadata = SetTokenMetadata[selectedSetToken];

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

  const calculateUSDValue = () => {
    const numValue = parseFloat(value || "0");
    return numValue * priceOneSetToken;
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <label htmlFor={controlId} className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {title}
        </label>
        {userCurrentSetToken && (
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Balance: {formatBalance(userCurrentSetToken.balance)} {setTokenMetadata.symbol}
          </span>
        )}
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
            className={`flex-1 px-4 py-3 border border-r-0 border-gray-300 dark:border-gray-600 rounded-l-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${inputClassName} ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
          />

          {/* Token Display */}
          <div className="px-4 py-3 border border-l-0 border-gray-300 dark:border-gray-600 rounded-r-lg bg-gray-50 dark:bg-gray-700">
            <div className="flex items-center gap-2">
              <img src={setTokenMetadata.icon} alt={setTokenMetadata.symbol} className="w-5 h-5" />
              <span className="font-medium text-gray-900 dark:text-white">{setTokenMetadata.symbol}</span>
            </div>
          </div>
        </div>

        {/* Max Button - only show for redeem action */}
        {!isIssuing && userCurrentSetToken && userCurrentSetToken.balance > BigInt(0) && (
          <Button
            size="sm"
            variant="ghost"
            onClick={handleMaxClick}
            className="absolute right-16 top-1/2 transform -translate-y-1/2 text-xs"
          >
            MAX
          </Button>
        )}
      </div>

      {/* USD Value Display */}
      {value && priceOneSetToken > 0 && (
        <div className="text-sm text-gray-500 dark:text-gray-400">≈ {formatCurrency(calculateUSDValue())}</div>
      )}
    </div>
  );
};
