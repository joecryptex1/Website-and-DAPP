"use client";

import React, { useMemo, useState, useEffect, useRef, useCallback } from "react";
import { useMediaQuery } from "react-responsive";
import { formatUnits } from "viem";

import { Card } from "@cryptex/ui";
import { IndexInput } from "./IndexInput";
import { TokenInput } from "./TokenInput";
import { TokenPriceIndex } from "../TokenPriceIndex";
import { TxButton } from "./TxButton";
import { SetTokenInfo } from "./SetTokenInfo";
import { MarketDataSlidePanel } from "./MarketDataSlidePanel";
import { MarketDataSection } from "./MarketDataSection";
import { capitalize, isNumbersOnly, isPositiveNumber } from "../../utils/validation";
import { Big18Math, SmartFormatter } from "../../utils/bigint";
import { useCrypto40Context } from "../../contexts/crypto40Context";
import { useSetTokenPrice } from "../../hooks/useSetTokenPrice";
import { useTokenBalance } from "../../hooks/useTokenBalance";
import { SupportedTokens, TokenMetadata, SetTokenMetadata, SupportedSetTokens } from "../../constants/tokens";
import { TYPOGRAPHY_STYLES } from "../../constants/styles";
import { isTokenApproved } from "../../utils/storage";
import { useAccount } from "wagmi";
import assetAllocation from "@/constants/assetAllocation.json";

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
    priceOneSetToken: number;
    action: TradeActions;
  }) => void;
  onNavigateBack?: () => void;
  initialValues?: {
    indexAmount: bigint;
    quotedTokenAmount: bigint;
    quotedToken: SupportedTokens;
  };
  initialAction?: TradeActions;
  shouldClearForm?: boolean;
}

export const IssueForm = ({
  onNavigateToConfirm,
  onNavigateBack,
  initialValues,
  initialAction,
  shouldClearForm,
}: IssueFormProps) => {
  const { address } = useAccount();
  const [mounted, setMounted] = useState(false);
  const isMobile = useMediaQuery({ query: "(max-width: 600px)" });
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
  const [isMarketPanelOpen, setIsMarketPanelOpen] = useState(false);

  const TOP_ASSETS_COUNT = 40;
  const coinCount = Math.min(assetAllocation.assets.length, TOP_ASSETS_COUNT);

  const handleMarketDataToggle = () => {
    setIsMarketPanelOpen(!isMarketPanelOpen);
  };

  const [inputValue, setInputValue] = useState(() => {
    if (!initialValues?.indexAmount) return "";
    return isDemoMode
      ? initialValues.indexAmount.toString()
      : formatNumber(parseFloat(formatUnits(BigInt(initialValues.indexAmount), 18)));
  });
  const [indexAmountBI, setIndexAmountBI] = useState<bigint>(() => initialValues?.indexAmount || BigInt(0));
  const [indexAmountStr, setIndexAmountStr] = useState(() => {
    if (!initialValues?.indexAmount) return "";
    return isDemoMode
      ? initialValues.indexAmount.toString()
      : formatNumber(parseFloat(formatUnits(BigInt(initialValues.indexAmount), 18)));
  });
  const [fetchingTransferData] = useState(false);
  const [currentAction, setCurrentAction] = useState(() => initialAction || TradeActions.issue);
  const [currentInputType, setCurrentInputType] = useState(InputTypes.index);
  const [quotedToken, setQuotedToken] = useState<SupportedTokens>(
    () => initialValues?.quotedToken || SupportedTokens.usdc,
  );
  const [quotedTokenAmount, setQuotedTokenAmount] = useState(() => {
    if (!initialValues?.quotedTokenAmount || !initialValues?.quotedToken) return "";
    return isDemoMode
      ? initialValues.quotedTokenAmount.toString()
      : formatNumber(
          parseFloat(
            formatUnits(BigInt(initialValues.quotedTokenAmount), TokenMetadata[initialValues.quotedToken].decimals),
          ),
        );
  });
  const [quotedTokenAmountBI, setQuotedTokenAmountBI] = useState<bigint>(() => {
    if (!initialValues?.quotedTokenAmount) return BigInt(0);

    //return typeof initialValues.quotedTokenAmount === "string"
    return !isDemoMode ? BigInt(initialValues.quotedTokenAmount) : initialValues.quotedTokenAmount;
  });
  const [quotedTokenAmountStr, setQuotedTokenAmountStr] = useState(() => {
    if (!initialValues?.quotedTokenAmount || !initialValues?.quotedToken) return "";
    return isDemoMode
      ? initialValues.quotedTokenAmount.toString()
      : formatNumber(
          parseFloat(
            formatUnits(BigInt(initialValues.quotedTokenAmount), TokenMetadata[initialValues.quotedToken].decimals),
          ),
        );
  });
  const [isCalculating, setIsCalculating] = useState(false);
  const calculationTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const [currentPrice, setCurrentPrice] = useState<number>(0);

  const resetValues = () => {
    setInputValue("");
    setIndexAmountBI(BigInt(0));
    setIndexAmountStr("");
    setQuotedTokenAmount("");
    setQuotedTokenAmountBI(BigInt(0));
    setQuotedTokenAmountStr("");
  };

  useEffect(() => {
    if (shouldClearForm) {
      resetValues();
    }
  }, [shouldClearForm]);

  // Sync currentAction when initialAction prop changes (from nav bar clicks)
  const prevInitialAction = useRef(initialAction);
  useEffect(() => {
    if (initialAction && prevInitialAction.current !== initialAction) {
      setCurrentAction(initialAction);
      prevInitialAction.current = initialAction;
    }
  }, [initialAction]);

  const { data: tokensBalances, isLoading: isBalancesLoading, refetch: refetchBalances } = useTokenBalance();

  const { selectedSetToken, snapshots, userCurrentSetToken } = useCrypto40Context();
  const { data: setTokenPriceData } = useSetTokenPrice(selectedSetToken);

  const { tokenAllowance, tokenBalance, setTokenBalance } = useMemo(() => {
    if (!tokensBalances) return { tokenAllowance: BigInt(0), tokenBalance: BigInt(0), setTokenBalance: BigInt(0) };

    return {
      tokenAllowance: tokensBalances[quotedToken].allowance,
      tokenBalance: tokensBalances[quotedToken].balance,
      setTokenBalance: tokensBalances[selectedSetToken]?.balance || BigInt(0),
    };
  }, [quotedToken, selectedSetToken, tokensBalances]);

  console.log("DBG:", tokenAllowance, isBalancesLoading);

  const { indexErrorMsg, tokenErrorMsg } = useMemo(() => {
    let indexErrorMsg, tokenErrorMsg;

    if (!isPositiveNumber(inputValue) && inputValue !== "") {
      return { indexErrorMsg: "Please enter a valid value.", tokenErrorMsg: undefined };
    }

    if (currentInputType === InputTypes.other && !isPositiveNumber(quotedTokenAmount) && quotedTokenAmount !== "") {
      return { indexErrorMsg: undefined, tokenErrorMsg: "Please enter a valid value." };
    }

    if (currentAction === TradeActions.issue) {
      // console.log("Balance validation debug:");
      // console.log("  - isDemoMode:", isDemoMode);
      // console.log("  - tokenBalance:", tokenBalance, "(" + tokenBalance.toString() + ")");
      // console.log("  - quotedTokenAmountBI:", quotedTokenAmountBI, "(" + quotedTokenAmountBI.toString() + ")");
      // console.log("  - quotedToken:", quotedToken);
      // console.log("  - comparison result:", tokenBalance < quotedTokenAmountBI);

      if (tokenBalance < quotedTokenAmountBI) {
        tokenErrorMsg = `Not enough ${quotedToken.toUpperCase()} to issue ${selectedSetToken.toUpperCase()}.`;
      } else if (setTokenPriceData && indexAmountBI > BigInt(0)) {
        // Calculate total USD value differently based on mode
        const totalUSD = isDemoMode
          ? Number(indexAmountBI) * setTokenPriceData.priceOneSetToken // In demo mode, use raw number
          : parseFloat(formatUnits(indexAmountBI, SetTokenMetadata[selectedSetToken].decimals)) *
            setTokenPriceData.priceOneSetToken;

        if (totalUSD < 10) {
          indexErrorMsg = `Minimum issue amount is $${formatNumber(10)}.`;
        }
      }
    } else {
      // For redeem action
      const userBalance = isDemoMode ? setTokenBalance : userCurrentSetToken?.balance || BigInt(0);

      if (userBalance < indexAmountBI) {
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
    isDemoMode,
    setTokenBalance,
  ]);

  // Debounced calculation function
  const debouncedCalculate = useCallback(
    (value: string, isIndex: boolean, immediate = false) => {
      if (calculationTimeoutRef.current) {
        clearTimeout(calculationTimeoutRef.current);
      }

      if (!value || currentPrice <= 0) {
        if (isIndex) {
          setQuotedTokenAmount("");
          setQuotedTokenAmountStr(""); // Add this line
          setQuotedTokenAmountBI(BigInt(0));
        } else {
          setInputValue("");
          setIndexAmountStr("");
          setIndexAmountBI(BigInt(0));
        }
        return;
      }

      const calculate = () => {
        setIsCalculating(true);
        try {
          if (isIndex) {
            // When index changes, update token amount
            const indexAmount = parseFloat(value);
            const totalUSD = indexAmount * currentPrice;
            const newTokenAmount = formatNumber(totalUSD);

            setQuotedTokenAmount(newTokenAmount);
            setQuotedTokenAmountStr(newTokenAmount);
            setQuotedTokenAmountBI(
              isDemoMode
                ? BigInt(Math.floor(parseFloat(newTokenAmount)))
                : SmartFormatter.parseAmount(newTokenAmount, TokenMetadata[quotedToken].decimals, false),
            );
          } else {
            // When token changes, update index amount
            const tokenAmount = parseFloat(value);
            const indexAmount = tokenAmount / currentPrice;
            const indexAmountString = formatNumber(indexAmount);

            setInputValue(indexAmountString);
            setIndexAmountStr(indexAmountString);
            setIndexAmountBI(
              isDemoMode
                ? BigInt(Math.floor(parseFloat(indexAmountString)))
                : SmartFormatter.parseAmount(indexAmountString, SetTokenMetadata[selectedSetToken].decimals, false),
            );
          }
        } catch (error) {
          console.error("Error during calculation:", error);
        } finally {
          setIsCalculating(false);
        }
      };

      if (immediate) {
        calculate();
      } else {
        calculationTimeoutRef.current = setTimeout(calculate, 500);
      }
    },
    [currentPrice, quotedToken, TokenMetadata, selectedSetToken, isDemoMode],
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  // Remove the useEffect that was causing the circular updates
  useEffect(() => {
    if (setTokenPriceData && currentInputType === InputTypes.index && indexAmountBI > BigInt(0)) {
      const indexAmountString = isDemoMode ? indexAmountBI.toString() : Big18Math.toFloatString(indexAmountBI);
      debouncedCalculate(indexAmountString, true, true);
    }
  }, [quotedToken, selectedSetToken]);

  // This is to handle price changes on the input
  useEffect(() => {
    const newPrice = setTokenPriceData?.priceOneSetToken || 0;
    if (newPrice > 0) {
      if (currentInputType === InputTypes.index && indexAmountStr) {
        debouncedCalculate(indexAmountStr, true, true);
      } else if (currentInputType === InputTypes.other && quotedTokenAmountStr) {
        debouncedCalculate(quotedTokenAmountStr, false, true);
      }
    }
  }, [currentPrice, setTokenPriceData]);

  if (!mounted) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-deep"></div>
        <span className={`ml-3 ${TYPOGRAPHY_STYLES.loading}`}>Loading...</span>
      </div>
    );
  }

  const handleIndexAmountChange = (event: string) => {
    setCurrentInputType(InputTypes.index);
    setInputValue(event);
    setIndexAmountStr(event);

    if (event === "") {
      setIndexAmountBI(BigInt(0));
      setQuotedTokenAmount("");
      setQuotedTokenAmountBI(BigInt(0));
      setQuotedTokenAmountStr("");
      return;
    }

    const isPartialNumber = /^-?\d*\.?\d*$/.test(event);
    if (!isPartialNumber) {
      return;
    }

    if (isNumbersOnly(event)) {
      const formattedValue = event.includes(".") ? formatNumber(parseFloat(event)) : event;

      try {
        const newIndexAmountBI = isDemoMode
          ? BigInt(Math.floor(parseFloat(formattedValue)))
          : SmartFormatter.parseAmount(formattedValue, SetTokenMetadata[selectedSetToken].decimals, false);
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
    setCurrentInputType(InputTypes.other);
    setQuotedTokenAmount(event);
    setQuotedTokenAmountStr(event);

    if (event === "") {
      setQuotedTokenAmountBI(BigInt(0));
      setInputValue("");
      setIndexAmountBI(BigInt(0));
      setIndexAmountStr("");
      return;
    }

    const isPartialNumber = /^-?\d*\.?\d*$/.test(event);
    if (!isPartialNumber) {
      return;
    }

    if (isPositiveNumber(event)) {
      const formattedValue = event.includes(".") ? formatNumber(parseFloat(event)) : event;

      try {
        const newQuotedTokenAmountBI = isDemoMode
          ? BigInt(Math.floor(parseFloat(formattedValue)))
          : SmartFormatter.parseAmount(formattedValue, TokenMetadata[quotedToken].decimals, false);
        setQuotedTokenAmountBI(newQuotedTokenAmountBI);
        debouncedCalculate(formattedValue, false);
      } catch (error) {
        console.warn("Error parsing token amount:", error);
      }
    } else {
      setQuotedTokenAmountBI(BigInt(0));
    }
  };

  const handleIndexMaxAmount = (amount: bigint) => {
    setIndexAmountBI(amount);

    const indexAmountString = isDemoMode
      ? amount.toString()
      : formatNumber(parseFloat(formatUnits(amount, SetTokenMetadata[selectedSetToken].decimals)));

    setInputValue(indexAmountString);
    setIndexAmountStr(indexAmountString);

    if (setTokenPriceData && amount > BigInt(0)) {
      debouncedCalculate(indexAmountString, true, true);
    }
  };

  const handleTokenMaxAmount = (amount: bigint) => {
    setCurrentInputType(InputTypes.other);
    setQuotedTokenAmountBI(amount);

    const tokenAmountString = isDemoMode
      ? amount.toString()
      : formatNumber(parseFloat(formatUnits(amount, TokenMetadata[quotedToken].decimals)));

    setQuotedTokenAmount(tokenAmountString);
    setQuotedTokenAmountStr(tokenAmountString);

    if (setTokenPriceData && amount > BigInt(0)) {
      debouncedCalculate(tokenAmountString, false, true);
    }
  };

  return (
    <div className="flex justify-center">
      <div className="relative w-full max-w-lg">
        {!isMobile && <MarketDataSlidePanel isOpen={isMarketPanelOpen} onToggle={handleMarketDataToggle} />}
        <Card
          variant="elevated"
          className="w-full relative z-10"
          style={{
            height: currentAction !== TradeActions.info ? "auto" : "36.4rem",
          }}
        >
          {/* Header with Tabs */}
          <div className="flex border-b border-gray-200 dark:border-gray-700">
            {onNavigateBack && (
              <button
                type="button"
                onClick={onNavigateBack}
                className="flex items-center px-3 py-3 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </button>
            )}
            <div className="flex flex-1 justify-between">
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
                    onPriceChange={setCurrentPrice}
                  />

                  {/* Market Data Button */}
                  {!isMobile && (
                    <button
                      type="button"
                      onClick={handleMarketDataToggle}
                      className={`w-full flex items-center justify-center gap-2 py-2 px-4 rounded-lg transition-all ${
                        isMarketPanelOpen
                          ? "bg-purple-600 dark:bg-purple-700 border border-purple-700 dark:border-purple-600 shadow-md ring-2 ring-purple-300 dark:ring-purple-500"
                          : "bg-purple-50 dark:bg-purple-900/20 hover:bg-purple-100 dark:hover:bg-purple-900/30 border border-purple-200 dark:border-purple-800"
                      }`}
                      aria-label="Toggle Market Data Panel"
                      aria-pressed={isMarketPanelOpen}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          handleMarketDataToggle();
                        }
                      }}
                    >
                      <svg
                        className={`w-4 h-4 ${
                          isMarketPanelOpen ? "text-white" : "text-purple-600 dark:text-purple-400"
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                        />
                      </svg>
                      <span
                        className={`text-sm font-medium ${
                          isMarketPanelOpen ? "text-white" : "text-purple-700 dark:text-purple-300"
                        }`}
                      >
                        Market Data
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full ${
                          isMarketPanelOpen
                            ? "bg-purple-500 dark:bg-purple-800 text-white"
                            : "bg-purple-200 dark:bg-purple-800 text-purple-700 dark:text-purple-300"
                        }`}
                      >
                        {coinCount} coins
                      </span>
                    </button>
                  )}

                  {isMobile && <MarketDataSection />}

                  {currentAction === TradeActions.issue && (
                    <>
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
                        title={`Expected Amount`}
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
                    </>
                  )}

                  {currentAction === TradeActions.redeem && (
                    <>
                      {/* Set Token Amount Input */}
                      <IndexInput
                        controlId="settoken-input"
                        value={inputValue}
                        title={"Redeem with"}
                        priceOneSetToken={setTokenPriceData?.priceOneSetToken || 0}
                        onFocus={() => setCurrentInputType(InputTypes.index)}
                        onBlur={() => setCurrentInputType(InputTypes.index)}
                        onChange={handleIndexAmountChange}
                        onSetMaxAmount={handleIndexMaxAmount}
                        isIssuing={false}
                        inputClassName={
                          currentInputType === InputTypes.index && (fetchingTransferData || isCalculating)
                            ? "animate-pulse"
                            : ""
                        }
                        disabled={(currentInputType === InputTypes.other && fetchingTransferData) || isCalculating}
                      />

                      {indexErrorMsg && <div className={TYPOGRAPHY_STYLES.statusError}>{indexErrorMsg}</div>}

                      {/* Token Amount Input */}
                      <TokenInput
                        controlId="token-input"
                        value={quotedTokenAmount}
                        title={`Expected Amount`}
                        inputToken={quotedToken}
                        onFocus={() => setCurrentInputType(InputTypes.other)}
                        onBlur={() => setCurrentInputType(InputTypes.index)}
                        setInputToken={(token: SupportedTokens) => setQuotedToken(token)}
                        onChange={(event: string) => handleTokenAmountChange(event)}
                        onSetMaxAmount={handleTokenMaxAmount}
                        isIssuing={false}
                        inputClassName={
                          currentInputType === InputTypes.index && (fetchingTransferData || isCalculating)
                            ? "animate-pulse"
                            : ""
                        }
                        disabled={(currentInputType === InputTypes.index && fetchingTransferData) || isCalculating}
                      />

                      {tokenErrorMsg && <div className={TYPOGRAPHY_STYLES.statusError}>{tokenErrorMsg}</div>}
                    </>
                  )}

                  {/* Approval Info Message */}
                  {(() => {
                    const hasAllowance =
                      currentAction === TradeActions.issue
                        ? isTokenApproved(
                            address || "",
                            TokenMetadata[quotedToken].address,
                            isDemoMode,
                            typeof tokensBalances?.[quotedToken]?.allowance === "bigint"
                              ? tokensBalances[quotedToken].allowance
                              : undefined,
                            quotedTokenAmountBI,
                          )
                        : isTokenApproved(
                            address || "",
                            SetTokenMetadata[selectedSetToken].token,
                            isDemoMode,
                            typeof tokensBalances?.[selectedSetToken]?.allowance === "bigint"
                              ? tokensBalances[selectedSetToken].allowance
                              : undefined,
                            indexAmountBI,
                          );

                    const tokenToApprove =
                      currentAction === TradeActions.issue ? quotedToken.toUpperCase() : selectedSetToken.toUpperCase();

                    return (
                      <>
                        {!hasAllowance && (
                          <div className="flex items-center gap-2 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                            <svg
                              className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0"
                              fill="currentColor"
                              viewBox="0 0 20 20"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                fillRule="evenodd"
                                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                                clipRule="evenodd"
                              />
                            </svg>
                            <span className="text-sm text-blue-800 dark:text-blue-200">
                              Approve {tokenToApprove} before you can swap it
                            </span>
                          </div>
                        )}

                        {/* Action Button */}
                        <TxButton
                          selectedSetToken={selectedSetToken}
                          quotedToken={quotedToken}
                          quotedTokenAmount={quotedTokenAmountBI}
                          indexAmount={indexAmountBI}
                          isIssuing={currentAction === TradeActions.issue}
                          hasAllowance={hasAllowance}
                          disabled={
                            !!indexErrorMsg ||
                            !!tokenErrorMsg ||
                            fetchingTransferData ||
                            indexAmountBI === BigInt(0) ||
                            quotedTokenAmountBI === BigInt(0)
                          }
                          onSuccess={() => {
                            onNavigateToConfirm({
                              indexAmount: (isDemoMode ? indexAmountStr : indexAmountBI) as bigint,
                              quotedTokenAmount: (isDemoMode ? quotedTokenAmountStr : quotedTokenAmountBI) as bigint,
                              selectedSetToken,
                              quotedToken,
                              priceOneSetToken: setTokenPriceData?.priceOneSetToken || 0,
                              action: currentAction,
                            });
                          }}
                          onApprovalSuccess={async () => {
                            await new Promise((resolve) => setTimeout(resolve, 500));
                            if (refetchBalances) {
                              await refetchBalances();
                            }
                          }}
                        />
                      </>
                    );
                  })()}
                </>
              ) : (
                <div className="flex justify-center items-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-deep"></div>
                  <span className={`ml-3 ${TYPOGRAPHY_STYLES.loading}`}>Loading...</span>
                </div>
              )}
            </div>
          ) : (
            <SetTokenInfo />
          )}
        </Card>
      </div>
    </div>
  );
};
