"use client";

import { useState } from "react";
import { Button } from "@cryptex/ui";
import { SupportedTokens, TokenMetadata } from "../../constants/tokens";
import { useTokenBalance } from "../../hooks/useTokenBalance";
import { isNumbersOnly } from "../../utils/validation";
import { formatUnits } from "viem";

export interface TokenInputProps {
  controlId: string;
  value: string;
  title: string;
  inputToken: SupportedTokens;
  onFocus: () => void;
  onBlur: () => void;
  setInputToken: (token: SupportedTokens) => void;
  onChange: (value: string) => void;
  onSetMaxAmount?: (amount: bigint) => void;
  isIssuing: boolean;
  inputClassName?: string;
  disabled?: boolean;
}

export const TokenInput = ({
  controlId,
  value,
  title,
  inputToken,
  onFocus,
  onBlur,
  setInputToken,
  onChange,
  onSetMaxAmount,
  isIssuing,
  inputClassName = "",
  disabled = false,
}: TokenInputProps) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const { data: tokensBalances } = useTokenBalance();
  const tokenMetadata = TokenMetadata[inputToken];
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    if (isNumbersOnly(newValue) || newValue === "") {
      onChange(newValue);
    }
  };

  const handleMaxClick = () => {
    if (tokensBalances) {
      onSetMaxAmount?.(tokensBalances[inputToken].balance);
    }
  };

  const formatBalance = (balance: bigint) => {
    if (isDemoMode) {
      // Convert BigInt to number and format with toLocaleString
      const balanceNumber = Number(balance);
      return balanceNumber.toLocaleString(undefined, {
        style: "decimal",
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      });
    }
    const formatted = formatUnits(balance, tokenMetadata.decimals);
    const [whole, decimal = ""] = formatted.split(".");
    const cleanedDecimal = decimal.replace(/0+$/, "");
    return cleanedDecimal ? `${whole}.${cleanedDecimal}` : whole;
  };

  return (
    <div className="space-y-2">
      <label htmlFor={controlId} className="text-sm font-medium text-gray-700 dark:text-gray-300">
        {title}
      </label>

      <div className="space-y-2">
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

          {/* Token Selector */}
          <div className="relative w-[40%]">
            <div className="h-full w-full border border-l-0 border-gray-300 dark:border-gray-600 rounded-r-lg bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white">
              <div className="flex flex-col gap-2 p-2">
                {/* Token Selector Button */}
                <button
                  type="button"
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="flex items-center justify-between w-full px-2 py-1 rounded-md hover:bg-gray-100 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-deep"
                >
                  <div className="flex items-center gap-2">
                    <img src={tokenMetadata.icon} alt={tokenMetadata.symbol} className="w-5 h-5" />
                    <span className="font-medium">{tokenMetadata.symbol}</span>
                  </div>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Balance and MAX Button */}
                <div className="flex items-center justify-end gap-2">
                  {isIssuing &&
                    !value.includes("Expected Amount") &&
                    tokensBalances &&
                    tokensBalances[inputToken]?.balance > BigInt(0) && (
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
                  {tokensBalances && tokensBalances[inputToken] && (
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {formatBalance(tokensBalances[inputToken].balance)} {tokenMetadata.symbol}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Dropdown */}
            {isDropdownOpen && (
              <div className="absolute top-full right-0 mt-1 w-48 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg z-10">
                {Object.values(SupportedTokens).map((token) => {
                  const metadata = TokenMetadata[token];
                  return (
                    <button
                      key={token}
                      onClick={() => {
                        setInputToken(token);
                        setIsDropdownOpen(false);
                      }}
                      className="w-full px-4 py-3 text-left hover:bg-gray-100 dark:hover:bg-gray-700 first:rounded-t-lg last:rounded-b-lg"
                    >
                      <div className="flex items-center gap-3">
                        <img src={metadata.icon} alt={metadata.symbol} className="w-5 h-5" />
                        <div>
                          <div className="font-medium text-gray-900 dark:text-white">{metadata.symbol}</div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">{metadata.name}</div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
