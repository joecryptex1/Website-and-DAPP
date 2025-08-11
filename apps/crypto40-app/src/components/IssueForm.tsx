"use client";

import React, { useMemo, useState, useEffect } from "react";
import { useMediaQuery } from "react-responsive";
import { useAccount } from "wagmi";
import { formatUnits, parseUnits } from "viem";

import { Button, Card } from "@cryptex/ui";
import WalletButton from "./WalletButton";
import { IndexInput } from "./IndexInput";
import { TokenInput } from "./TokenInput";
import { TokenPriceIndex } from "./TokenPriceIndex";
import { capitalize, isNumbersOnly, isPositiveNumber } from "../utils/validation";
import { Big18Math } from "../utils/bigint";
import { useCrypto40Context } from "../contexts/crypto40Context";
import { useSetTokenPrice } from "../hooks/useSetTokenPrice";
import { useTokensBalances } from "../hooks/useTokenBalance";
import { SupportedTokens, TokenMetadata, SupportedSetTokens, SetTokenMetadata } from "../constants/tokens";

enum TradeActions {
  issue = "issue",
  redeem = "redeem",
  info = "info",
}

enum InputTypes {
  index = "index",
  other = "other",
}

export const IssueForm = () => {
  const { address: userAddress } = useAccount();
  const [mounted, setMounted] = useState(false);
  const isMobile = useMediaQuery({ query: "(max-width: 600px)" });
  const [inputValue, setInputValue] = useState("");
  const [indexAmountBI, setIndexAmountBI] = useState(BigInt(0));
  const [fetchingTransferData] = useState(false);
  const [currentAction, setCurrentAction] = useState(TradeActions.issue);
  const [currentInputType, setCurrentInputType] = useState(InputTypes.index);
  const [quotedToken, setQuotedToken] = useState<SupportedTokens>(SupportedTokens.usdc);
  const [quotedTokenAmount, setQuotedTokenAmount] = useState("");
  const [quotedTokenAmountBI, setQuotedTokenAmountBI] = useState(BigInt(0));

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

  const { indexErrorMsg, tokenErrorMsg } = useMemo(() => {
    let indexErrorMsg, tokenErrorMsg;
    //const setTokenMetadata = SetTokenMetadata[selectedSetToken];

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
          indexErrorMsg = "Minimum issue amount is $10.00.";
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

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-gray-600 dark:text-gray-400">Loading...</span>
      </div>
    );
  }

  console.log("User address:", userAddress);

  const resetValues = () => {
    setInputValue("");
    setIndexAmountBI(BigInt(0));
    setQuotedTokenAmount("");
    setQuotedTokenAmountBI(BigInt(0));
  };

  const handleIndexAmountChange = (event: string) => {
    if (isNumbersOnly(event)) {
      setInputValue(event);
      setIndexAmountBI(Big18Math.fromFloatString(event));
    }
  };

  const handleTokenAmountChange = (event: string) => {
    setQuotedTokenAmount(event);
    if (isPositiveNumber(event)) {
      setQuotedTokenAmountBI(parseUnits(event, TokenMetadata[quotedToken].decimals));
    } else {
      setQuotedTokenAmountBI(BigInt(0));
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
        <div className="flex justify-between items-center border-b border-gray-200 dark:border-gray-700 mb-6">
          <div className="flex-1" />
          <WalletButton size="sm" showStatus={true} className="absolute top-4 right-4" />
        </div>
        <div className="flex justify-between border-b border-gray-200 dark:border-gray-700 mb-6">
          {Object.keys(TradeActions).map((key) => {
            const action = TradeActions[key as keyof typeof TradeActions];
            return (
              <button
                key={action}
                type="button"
                onClick={() => setCurrentAction(action)}
                className={`flex-1 py-3 text-center font-medium transition-colors ${
                  currentAction === action
                    ? "text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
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
                  priceOneSetToken={setTokenPriceData?.priceOneSetToken || 0}
                  oracleAddress={process.env.NEXT_PUBLIC_CRYPTO40_PRICE_ORACLE_ADDRESS as `0x${string}`}
                />

                {/* Set Token Amount Input */}
                <IndexInput
                  controlId="settoken-input"
                  value={inputValue}
                  title={`${SetTokenMetadata[selectedSetToken].symbol} Amount`}
                  priceOneSetToken={setTokenPriceData?.priceOneSetToken || 0}
                  onFocus={() => setCurrentInputType(InputTypes.index)}
                  onBlur={() => setCurrentInputType(InputTypes.index)}
                  onChange={handleIndexAmountChange}
                  onSetMaxAmount={(amount: bigint) => {
                    setIndexAmountBI(amount);
                    setInputValue(Big18Math.toFloatString(amount));
                  }}
                  isIssuing={currentAction === TradeActions.issue}
                  inputClassName={currentInputType === InputTypes.index && fetchingTransferData ? "animate-pulse" : ""}
                  disabled={currentInputType === InputTypes.other && fetchingTransferData}
                />

                {indexErrorMsg && (
                  <div className="text-red-600 dark:text-red-400 text-sm font-medium">{indexErrorMsg}</div>
                )}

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
                  onSetMaxAmount={(amount: bigint) => {
                    setCurrentInputType(InputTypes.other);
                    setQuotedTokenAmountBI(amount);
                    setQuotedTokenAmount(formatUnits(amount, TokenMetadata[quotedToken].decimals));
                  }}
                  isIssuing={currentAction === TradeActions.issue}
                  inputClassName={currentInputType === InputTypes.index && fetchingTransferData ? "animate-pulse" : ""}
                  disabled={currentInputType === InputTypes.index && fetchingTransferData}
                />

                {tokenErrorMsg && (
                  <div className="text-red-600 dark:text-red-400 text-sm font-medium">{tokenErrorMsg}</div>
                )}

                {/* Action Button */}
                <TxButton
                  selectedSetToken={selectedSetToken}
                  indexAmountBI={indexAmountBI}
                  quotedToken={quotedToken}
                  quotedTokenAmountBI={quotedTokenAmountBI}
                  isIssuing={currentAction === TradeActions.issue}
                  hasAllowance={
                    currentAction === TradeActions.issue
                      ? tokenAllowance >= quotedTokenAmountBI
                      : (userCurrentSetToken?.allowance || BigInt(0)) >= indexAmountBI
                  }
                  disabled={!!indexErrorMsg || !!tokenErrorMsg || fetchingTransferData}
                  onSuccess={() => resetValues()}
                />
              </>
            ) : (
              <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-3 text-gray-600 dark:text-gray-400">Loading...</span>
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

const TxButton = ({
  selectedSetToken,
  // _indexAmountBI,
  quotedToken,
  // _quotedTokenAmountBI,
  hasAllowance,
  isIssuing,
  disabled,
  onSuccess,
}: {
  selectedSetToken: SupportedSetTokens;
  indexAmountBI: bigint;
  quotedToken: SupportedTokens;
  quotedTokenAmountBI: bigint;
  hasAllowance: boolean;
  isIssuing: boolean;
  disabled: boolean;
  onSuccess: () => void;
}) => {
  const [writingTx, setWritingTx] = useState(false);

  const handleTransaction = async () => {
    setWritingTx(true);
    try {
      // Simulate transaction
      await new Promise((resolve) => setTimeout(resolve, 2000));
      onSuccess();
    } catch (error) {
      console.error("Transaction failed:", error);
    } finally {
      setWritingTx(false);
    }
  };

  const handleApprove = async () => {
    setWritingTx(true);
    try {
      // Simulate approval
      await new Promise((resolve) => setTimeout(resolve, 1500));
    } catch (error) {
      console.error("Approval failed:", error);
    } finally {
      setWritingTx(false);
    }
  };

  if (!hasAllowance) {
    return (
      <Button
        onClick={handleApprove}
        disabled={disabled || writingTx}
        isLoading={writingTx}
        className="w-full"
        size="lg"
      >
        {writingTx
          ? `Approving ${isIssuing ? quotedToken.toUpperCase() : selectedSetToken.toUpperCase()}`
          : `Approve ${isIssuing ? quotedToken.toUpperCase() : selectedSetToken.toUpperCase()}`}
      </Button>
    );
  }

  return (
    <Button
      onClick={handleTransaction}
      disabled={disabled || writingTx}
      isLoading={writingTx}
      className="w-full"
      size="lg"
    >
      {isIssuing ? "Issue" : "Redeem"}
    </Button>
  );
};

const SetTokenInfo = () => {
  const { selectedSetToken } = useCrypto40Context();
  const { data: setTokenPriceData } = useSetTokenPrice(selectedSetToken);
  const setTokenMetadata = SetTokenMetadata[selectedSetToken];

  return (
    <div className="space-y-6">
      <div className="text-center">
        <img src={setTokenMetadata.icon} alt={setTokenMetadata.symbol} className="w-16 h-16 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{setTokenMetadata.name}</h2>
        <p className="text-gray-600 dark:text-gray-400">{setTokenMetadata.symbol}</p>
      </div>

      {setTokenPriceData && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <div className="text-sm text-gray-600 dark:text-gray-400">Price</div>
            <div className="text-lg font-semibold text-gray-900 dark:text-white">
              ${setTokenPriceData.priceOneSetToken.toFixed(2)}
            </div>
          </div>
          <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <div className="text-sm text-gray-600 dark:text-gray-400">Market Cap</div>
            <div className="text-lg font-semibold text-gray-900 dark:text-white">
              ${(setTokenPriceData.marketCap / 1000000).toFixed(1)}M
            </div>
          </div>
          <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <div className="text-sm text-gray-600 dark:text-gray-400">TVL</div>
            <div className="text-lg font-semibold text-gray-900 dark:text-white">
              ${(setTokenPriceData.totalValueLocked / 1000000).toFixed(1)}M
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
