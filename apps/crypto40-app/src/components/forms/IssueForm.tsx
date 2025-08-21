"use client";

import React, { useMemo, useState, useEffect, useRef, useCallback } from "react";
import { useMediaQuery } from "react-responsive";
import { formatUnits, parseUnits } from "viem";

import { Card } from "@cryptex/ui";
import { WalletButton } from "../web3/wallet/WalletButton";
import { IndexInput } from "./IndexInput";
import { TokenInput } from "./TokenInput";
import { TokenPriceIndex } from "../TokenPriceIndex";
import { TxButton } from "./TxButton";
import { SetTokenInfo } from "./SetTokenInfo";
import { capitalize, isNumbersOnly, isPositiveNumber } from "../../utils/validation";
import { Big18Math } from "../../utils/bigint";
import { useCrypto40Context } from "../../contexts/crypto40Context";
import { useSetTokenPrice } from "../../hooks/useSetTokenPrice";
import { useTokensBalances } from "../../hooks/useTokenBalance";
import { SupportedTokens, TokenMetadata, SetTokenMetadata, SupportedSetTokens } from "../../constants/tokens";
import { TYPOGRAPHY_STYLES } from "../../constants/styles";
import { isTokenApproved } from "../../utils/storage";
import { useAccount } from "wagmi";

// Utility function for number formatting
const formatNumber = (value: number, maxDecimals = 6): string => {
  // First convert to fixed number of decimals
  const fixed = value.toFixed(maxDecimals);
  // Remove trailing zeros after decimal point
  const trimmed = fixed.replace(/\.?0+$/, "");
  return trimmed;
};

enum TradeActions {
  issue = "issue",
  redeem = "redeem",
  info = "info",
}

enum InputTypes {
  index = "index",
  other = "other",
}

interface IssueFormProps {
  onNavigateToConfirm: (details: {
    indexAmount: bigint;
    quotedTokenAmount: bigint;
    selectedSetToken: SupportedSetTokens;
    quotedToken: SupportedTokens;
  }) => void;
  initialValues?: {
    indexAmount: bigint;
    quotedTokenAmount: bigint;
    quotedToken: SupportedTokens;
  };
}

export const IssueForm = ({ onNavigateToConfirm, initialValues }: IssueFormProps) => {
  const { address } = useAccount();
  const [mounted, setMounted] = useState(false);
  const [approvalKey, setApprovalKey] = useState(0); // TODO: remove this after demo
  const isMobile = useMediaQuery({ query: "(max-width: 600px)" });
  const [inputValue, setInputValue] = useState(() =>
    initialValues?.indexAmount ? formatNumber(parseFloat(formatUnits(initialValues.indexAmount, 18))) : "",
  );
  const [indexAmountBI, setIndexAmountBI] = useState(() => initialValues?.indexAmount || BigInt(0));
  const [fetchingTransferData] = useState(false);
  const [currentAction, setCurrentAction] = useState(TradeActions.issue);
  const [currentInputType, setCurrentInputType] = useState(InputTypes.index);
  const [quotedToken, setQuotedToken] = useState<SupportedTokens>(
    () => initialValues?.quotedToken || SupportedTokens.usdc,
  );
  const [quotedTokenAmount, setQuotedTokenAmount] = useState(() =>
    initialValues?.quotedTokenAmount
      ? formatNumber(
          parseFloat(formatUnits(initialValues.quotedTokenAmount, TokenMetadata[initialValues.quotedToken].decimals)),
        )
      : "",
  );
  const [quotedTokenAmountBI, setQuotedTokenAmountBI] = useState(() => initialValues?.quotedTokenAmount || BigInt(0));
  const [isCalculating, setIsCalculating] = useState(false);
  const calculationTimeoutRef = useRef<ReturnType<typeof setTimeout>>();

  const { data: tokensBalances } = useTokensBalances();
  const { selectedSetToken, snapshots, userCurrentSetToken } = useCrypto40Context();
  const { data: setTokenPriceData } = useSetTokenPrice(selectedSetToken);

  const { tokenAllowance, tokenBalance } = useMemo(() => {
    if (!tokensBalances) return { tokenAllowance: BigInt(0), tokenBalance: BigInt(0) };

    return {
      tokenAllowance: tokensBalances[quotedToken].allowance,
      tokenBalance: tokensBalances[quotedToken].balance,
    };
  }, [quotedToken, tokensBalances]);

  console.log("Token info: ", tokenAllowance, approvalKey);

  const { indexErrorMsg, tokenErrorMsg } = useMemo(() => {
    let indexErrorMsg, tokenErrorMsg;

    if (!isPositiveNumber(inputValue) && inputValue !== "") {
      return { indexErrorMsg: "Please enter a valid value.", tokenErrorMsg: undefined };
    }

    if (currentInputType === InputTypes.other && !isPositiveNumber(quotedTokenAmount) && quotedTokenAmount !== "") {
      return { indexErrorMsg: undefined, tokenErrorMsg: "Please enter a valid value." };
    }

    if (currentAction === TradeActions.issue) {
      if (tokenBalance < quotedTokenAmountBI) {
        tokenErrorMsg = `Not enough ${quotedToken.toUpperCase()} to issue ${selectedSetToken.toUpperCase()}.`;
      } else if (setTokenPriceData && indexAmountBI > BigInt(0)) {
        const totalUSD =
          parseFloat(formatUnits(indexAmountBI, SetTokenMetadata[selectedSetToken].decimals)) *
          setTokenPriceData.priceOneSetToken;
        if (totalUSD < 10) {
          indexErrorMsg = `Minimum issue amount is $${formatNumber(10)}.`;
        }
      }
    } else if (userCurrentSetToken) {
      if (userCurrentSetToken.balance < indexAmountBI) {
        indexErrorMsg = `Not enough ${selectedSetToken.toUpperCase()} to redeem.`;
      }
    }

    return { indexErrorMsg, tokenErrorMsg };
  }, [
    currentAction,
    currentInputType,
    indexAmountBI,
    inputValue,
    quotedTokenAmount,
    selectedSetToken,
    tokenBalance,
    userCurrentSetToken,
    quotedTokenAmountBI,
    quotedToken,
    setTokenPriceData,
  ]);

  // Debounced calculation function
  const debouncedCalculate = useCallback(
    (value: string, isIndex: boolean, immediate = false) => {
      // Clear any pending calculation
      if (calculationTimeoutRef.current) {
        clearTimeout(calculationTimeoutRef.current);
      }

      // If no value or no price data, reset the other input
      if (!value || !setTokenPriceData) {
        if (isIndex) {
          setQuotedTokenAmount("");
          setQuotedTokenAmountBI(BigInt(0));
        } else {
          setInputValue("");
          setIndexAmountBI(BigInt(0));
        }
        return;
      }

      const calculate = () => {
        setIsCalculating(true);
        try {
          if (isIndex) {
            // Calculate token amount from index amount
            const indexAmount = parseFloat(value);
            const totalUSD = indexAmount * setTokenPriceData.priceOneSetToken;
            const newTokenAmount = formatNumber(totalUSD);

            setQuotedTokenAmount(newTokenAmount);
            setQuotedTokenAmountBI(parseUnits(newTokenAmount, TokenMetadata[quotedToken].decimals));
          } else {
            // Calculate index amount from token amount
            const tokenAmount = parseFloat(value);
            const indexAmount = tokenAmount / setTokenPriceData.priceOneSetToken;
            const indexAmountString = formatNumber(indexAmount);

            setInputValue(indexAmountString);
            setIndexAmountBI(Big18Math.fromFloatString(indexAmountString));
          }
        } finally {
          setIsCalculating(false);
        }
      };

      // Either run immediately or set a timeout
      if (immediate) {
        calculate();
      } else {
        calculationTimeoutRef.current = setTimeout(calculate, 500); // 500ms debounce
      }
    },
    [setTokenPriceData, quotedToken, TokenMetadata],
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  // Update the useEffect to use the debounced calculation
  useEffect(() => {
    if (setTokenPriceData && indexAmountBI > BigInt(0)) {
      const indexAmountString = Big18Math.toFloatString(indexAmountBI);
      debouncedCalculate(indexAmountString, true, true);
    }
  }, [quotedToken, setTokenPriceData, indexAmountBI, selectedSetToken, debouncedCalculate]);

  if (!mounted) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className={`ml-3 ${TYPOGRAPHY_STYLES.loading}`}>Loading...</span>
      </div>
    );
  }

  const resetValues = () => {
    setInputValue("");
    setIndexAmountBI(BigInt(0));
    setQuotedTokenAmount("");
    setQuotedTokenAmountBI(BigInt(0));
  };

  const handleIndexAmountChange = (event: string) => {
    setInputValue(event);

    // Handle empty input
    if (event === "") {
      setIndexAmountBI(BigInt(0));
      setQuotedTokenAmount("");
      setQuotedTokenAmountBI(BigInt(0));
      return;
    }

    // Allow partial numbers during typing (e.g., "1.", ".5", "-" at start)
    const isPartialNumber = /^-?\d*\.?\d*$/.test(event);
    if (!isPartialNumber) {
      return;
    }

    // Only perform calculations if we have a valid positive number
    if (isNumbersOnly(event)) {
      const formattedValue = event.includes(".") ? formatNumber(parseFloat(event)) : event;

      try {
        const newIndexAmountBI = Big18Math.fromFloatString(formattedValue);
        setIndexAmountBI(newIndexAmountBI);
        debouncedCalculate(formattedValue, true);
      } catch (error) {
        console.warn("Error parsing index amount:", error);
      }
    } else {
      setIndexAmountBI(BigInt(0));
    }
  };

  const handleTokenAmountChange = (event: string) => {
    // Always update the display value for better UX during typing
    setQuotedTokenAmount(event);

    // Handle empty input
    if (event === "") {
      setQuotedTokenAmountBI(BigInt(0));
      setInputValue("");
      setIndexAmountBI(BigInt(0));
      return;
    }

    // Allow partial numbers during typing (e.g., "1.", ".5", "-" at start)
    const isPartialNumber = /^-?\d*\.?\d*$/.test(event);
    if (!isPartialNumber) {
      return;
    }

    // Only perform calculations if we have a valid positive number
    if (isPositiveNumber(event)) {
      // Format the input value if it contains a decimal point
      const formattedValue = event.includes(".") ? formatNumber(parseFloat(event)) : event;

      try {
        const newQuotedTokenAmountBI = parseUnits(formattedValue, TokenMetadata[quotedToken].decimals);
        setQuotedTokenAmountBI(newQuotedTokenAmountBI);
        debouncedCalculate(formattedValue, false);
      } catch (error) {
        console.warn("Error parsing token amount:", error);
      }
    } else {
      setQuotedTokenAmountBI(BigInt(0));
    }
  };

  // Update the max amount handlers to use the formatted numbers
  const handleIndexMaxAmount = (amount: bigint) => {
    setIndexAmountBI(amount);
    const indexAmountString = formatNumber(
      parseFloat(formatUnits(amount, SetTokenMetadata[selectedSetToken].decimals)),
    );
    setInputValue(indexAmountString);

    // Use immediate calculation for max amount
    if (setTokenPriceData && amount > BigInt(0)) {
      debouncedCalculate(indexAmountString, true, true);
    }
  };

  const handleTokenMaxAmount = (amount: bigint) => {
    setCurrentInputType(InputTypes.other);
    setQuotedTokenAmountBI(amount);
    const tokenAmountString = formatNumber(parseFloat(formatUnits(amount, TokenMetadata[quotedToken].decimals)));
    setQuotedTokenAmount(tokenAmountString);

    // Use immediate calculation for max amount
    if (setTokenPriceData && amount > BigInt(0)) {
      debouncedCalculate(tokenAmountString, false, true);
    }
  };

  return (
    <div className="flex justify-center">
      <Card
        variant="elevated"
        className={`w-full ${currentAction !== TradeActions.info ? "max-w-md" : "max-w-2xl"}`}
        style={{
          height: currentAction !== TradeActions.info ? "auto" : "30rem",
        }}
      >
        {/* Header with Tabs and Wallet */}
        <div className="flex justify-between items-center">
          <div className="flex-1" />
          <WalletButton size="sm" showStatus={true} className="absolute top-4 right-4" />
        </div>
        <div className="flex justify-between border-b border-gray-200 dark:border-gray-700">
          {Object.keys(TradeActions).map((key) => {
            const action = TradeActions[key as keyof typeof TradeActions];
            return (
              <button
                key={action}
                type="button"
                onClick={() => setCurrentAction(action)}
                className={`flex-1 py-3 ${TYPOGRAPHY_STYLES.tab} ${
                  currentAction === action ? TYPOGRAPHY_STYLES.tabActive : TYPOGRAPHY_STYLES.tabInactive
                }`}
              >
                {capitalize(action)}
              </button>
            );
          })}
        </div>

        {currentAction !== TradeActions.info ? (
          <div className={`space-y-6 ${!isMobile ? "p-2" : "p-1"}`}>
            {snapshots ? (
              <>
                {/* Token Price Index Display */}
                <TokenPriceIndex
                  priceOneSetToken={
                    setTokenPriceData?.priceOneSetToken
                      ? parseFloat(formatNumber(setTokenPriceData.priceOneSetToken))
                      : 0
                  }
                  oracleAddress={process.env.NEXT_PUBLIC_CRYPTO40_PRICE_ORACLE_ADDRESS as `0x${string}`}
                />

                {/* Token Amount Input */}
                <TokenInput
                  controlId="token-input"
                  value={quotedTokenAmount}
                  title={currentAction === TradeActions.issue ? "Issue with" : "Receive in"}
                  inputToken={quotedToken}
                  onFocus={() => setCurrentInputType(InputTypes.other)}
                  onBlur={() => setCurrentInputType(InputTypes.index)}
                  setInputToken={(token: SupportedTokens) => setQuotedToken(token)}
                  onChange={(event: string) => handleTokenAmountChange(event)}
                  onSetMaxAmount={handleTokenMaxAmount}
                  isIssuing={currentAction === TradeActions.issue}
                  inputClassName={
                    currentInputType === InputTypes.index && (fetchingTransferData || isCalculating)
                      ? "animate-pulse"
                      : ""
                  }
                  disabled={(currentInputType === InputTypes.index && fetchingTransferData) || isCalculating}
                />

                {tokenErrorMsg && <div className={TYPOGRAPHY_STYLES.statusError}>{tokenErrorMsg}</div>}

                {/* Set Token Amount Input */}
                <IndexInput
                  controlId="settoken-input"
                  value={inputValue}
                  title={`${SetTokenMetadata[selectedSetToken].symbol} Amount`}
                  priceOneSetToken={setTokenPriceData?.priceOneSetToken || 0}
                  onFocus={() => setCurrentInputType(InputTypes.index)}
                  onBlur={() => setCurrentInputType(InputTypes.index)}
                  onChange={handleIndexAmountChange}
                  onSetMaxAmount={handleIndexMaxAmount}
                  isIssuing={currentAction === TradeActions.issue}
                  inputClassName={
                    currentInputType === InputTypes.index && (fetchingTransferData || isCalculating)
                      ? "animate-pulse"
                      : ""
                  }
                  disabled={(currentInputType === InputTypes.other && fetchingTransferData) || isCalculating}
                />

                {indexErrorMsg && <div className={TYPOGRAPHY_STYLES.statusError}>{indexErrorMsg}</div>}

                {/* Action Button */}
                <TxButton
                  selectedSetToken={selectedSetToken}
                  quotedToken={quotedToken}
                  isIssuing={currentAction === TradeActions.issue}
                  hasAllowance={
                    currentAction === TradeActions.issue
                      ? isTokenApproved(address || "", TokenMetadata[quotedToken].address)
                      : isTokenApproved(address || "", SetTokenMetadata[selectedSetToken].token)
                  }
                  disabled={
                    !!indexErrorMsg ||
                    !!tokenErrorMsg ||
                    fetchingTransferData ||
                    indexAmountBI === BigInt(0) ||
                    quotedTokenAmountBI === BigInt(0)
                  }
                  onSuccess={() => {
                    if (currentAction === TradeActions.issue) {
                      onNavigateToConfirm({
                        indexAmount: indexAmountBI,
                        quotedTokenAmount: quotedTokenAmountBI,
                        selectedSetToken,
                        quotedToken,
                      });
                    } else {
                      resetValues();
                    }
                  }}
                  onApprovalSuccess={() => setApprovalKey((prev) => prev + 1)} // TODO: remove this after demo
                />
              </>
            ) : (
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className={`ml-3 ${TYPOGRAPHY_STYLES.loading}`}>Loading...</span>
              </div>
            )}
          </div>
        ) : (
          <SetTokenInfo />
        )}
      </Card>
    </div>
  );
};
