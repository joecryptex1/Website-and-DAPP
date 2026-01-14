"use client";

import React from "react";
import { createPortal } from "react-dom";
import { SupportedTokens, TokenMetadata, SupportedSetTokens, SetTokenMetadata } from "../../constants/tokens";
import { TYPOGRAPHY_STYLES } from "../../constants/styles";

interface ApproveTokenModalProps {
  token: SupportedTokens | SupportedSetTokens;
  amount: bigint;
  isDemoMode?: boolean;
  chainName?: string;
  providerName?: string;
  providerIcon?: string;
  networkFeeUSD?: number;
  networkFeeETH?: number;
  isApproving?: boolean;
  error?: string | null;
  onApprove: (isUnlimited: boolean) => void;
  onBack?: () => void;
}

//TODO: Calculate network fee for transaction
export const ApproveTokenModal: React.FC<ApproveTokenModalProps> = ({
  token,
  amount,
  isDemoMode = false,
  chainName = "Ethereum",
  networkFeeUSD = 0.41,
  networkFeeETH = 0.00010095,
  isApproving = false,
  error = null,
  onApprove,
  onBack,
}) => {
  //const [isUnlimited, setIsUnlimited] = useState(false);

  const getTokenMetadata = (): { symbol: string; icon: string; decimals: number } => {
    if (token in SupportedTokens) {
      const metadata = TokenMetadata[token as SupportedTokens];
      return { symbol: metadata.symbol, icon: metadata.icon, decimals: metadata.decimals };
    } else {
      const metadata = SetTokenMetadata[token as SupportedSetTokens];
      return { symbol: metadata.symbol, icon: metadata.icon, decimals: metadata.decimals };
    }
  };

  const tokenMetadata = getTokenMetadata();

  const getChainIcon = (chain: string): string => {
    const lowerChain = chain.toLowerCase();

    if (lowerChain.includes("arbitrum")) {
      return "/icons/arb.png";
    }
    if (lowerChain.includes("base")) {
      return "/icons/base.png";
    }

    return "/icons/eth.png";
  };

  const formatAmount = (amt: bigint, decimals: number): string => {
    // In demo mode, amount is already a human-readable integer (no decimals encoding)
    // In real mode, amount is encoded with full decimals (e.g., 100500000n for 100.5 USDC)
    if (isDemoMode) {
      return amt.toLocaleString();
    }

    const divisor = BigInt(10 ** decimals);
    const wholePart = amt / divisor;
    const fractionalPart = amt % divisor;
    const fractionalStr = fractionalPart.toString().padStart(decimals, "0").slice(0, 6).replace(/0+$/, "");

    if (fractionalStr === "") {
      return wholePart.toLocaleString();
    }
    return `${wholePart.toLocaleString()}.${fractionalStr}`;
  };

  const formattedAmount = formatAmount(amount, tokenMetadata.decimals);

  // const handleToggleUnlimited = () => {
  //   setIsUnlimited((prev) => !prev);
  // };

  const handleApproveClick = () => {
    onApprove(false);
  };

  const handleBackClick = () => {
    if (onBack) {
      onBack();
    }
  };

  const modalContent = (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-lg mx-4 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl overflow-hidden">
        <div className="relative flex items-center justify-center px-4 py-4 border-b border-gray-200 dark:border-gray-700">
          {onBack && (
            <button
              type="button"
              onClick={handleBackClick}
              className="absolute left-4 p-2 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
              aria-label="Go back"
            >
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </button>
          )}
          <h2 className={`${TYPOGRAPHY_STYLES.h2} text-xl`}>Approve</h2>
        </div>

        <div className="p-4 space-y-4">
          {/* Token Section with Unlimited Toggle */}
          <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {/* Token Icon */}
                <div className="relative">
                  <img src={tokenMetadata.icon} alt={tokenMetadata.symbol} className="w-12 h-12 rounded-full" />
                  {/* Chain Badge */}
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-white rounded-full flex items-center justify-center overflow-hidden">
                    <img src={getChainIcon(chainName)} alt={chainName} className="w-full h-full object-cover" />
                  </div>
                </div>

                {/* Token Info */}
                <div>
                  <div className={`${TYPOGRAPHY_STYLES.bodyLarge} text-gray-900 dark:text-white`}>
                    {formattedAmount} {tokenMetadata.symbol}
                  </div>
                  <div className={`${TYPOGRAPHY_STYLES.bodySmall} text-gray-500 dark:text-gray-400`}>{chainName}</div>
                </div>
              </div>

              {/* Unlimited Toggle
              <div className="flex items-center gap-3">
                <span className={`${TYPOGRAPHY_STYLES.bodyMedium} text-gray-700 dark:text-gray-300`}>Unlimited</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isUnlimited}
                  onClick={handleToggleUnlimited}
                  className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                    isUnlimited ? "bg-blue-600" : "bg-gray-300 dark:bg-gray-600"
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                      isUnlimited ? "translate-x-7" : "translate-x-1"
                    }`}
                  />
                </button>
              </div> */}
            </div>
          </div>

          {/* Network Section */}
          <div className="flex items-center justify-between py-3">
            <span className={`${TYPOGRAPHY_STYLES.bodyMedium} text-gray-600 dark:text-gray-400`}>Network</span>
            <span className={`${TYPOGRAPHY_STYLES.bodyMedium} text-gray-900 dark:text-white`}>{chainName}</span>
          </div>

          {/* Network Fee Section */}
          <div className="w-full bg-gray-50 dark:bg-gray-900/50 rounded-lg px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className={`${TYPOGRAPHY_STYLES.bodyMedium} text-gray-600 dark:text-gray-400`}>Network fee</span>
              <button
                type="button"
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                aria-label="Network fee info"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-right">
                <div className={`${TYPOGRAPHY_STYLES.bodyMedium} text-gray-900 dark:text-white`}>
                  ${networkFeeUSD.toFixed(2)}
                </div>
                <div className={`${TYPOGRAPHY_STYLES.bodySmall} text-gray-500 dark:text-gray-400`}>
                  {networkFeeETH.toFixed(8)} ETH
                </div>
              </div>
              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </div>
        </div>

        <div className="p-4 pt-2">
          {/* Error Message */}
          {error && (
            <div
              className="mb-4 flex items-start gap-3 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg"
              role="alert"
              aria-live="polite"
            >
              <svg
                className="w-5 h-5 text-red-500 dark:text-red-400 flex-shrink-0 mt-0.5"
                fill="currentColor"
                viewBox="0 0 20 20"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                  clipRule="evenodd"
                />
              </svg>
              <div className="flex-1">
                <p className="text-sm font-medium text-red-800 dark:text-red-200">Approval failed</p>
                <p className="text-sm text-red-700 dark:text-red-300 mt-0.5">{error}</p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleApproveClick}
            disabled={isApproving}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white font-semibold py-4 px-6 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            {isApproving ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="none"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                Approving...
              </span>
            ) : (
              `Approve ${tokenMetadata.symbol}`
            )}
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(modalContent, document.body) : null;
};
