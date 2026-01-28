"use client";

import { useState, useEffect, useCallback } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useChainId, useChains } from "wagmi";
import { Button } from "@cryptex/ui";
import { SupportedTokens, TokenMetadata, SupportedSetTokens, SetTokenMetadata } from "../../constants/tokens";
import { saveTokenApproval } from "../../utils/storage";
import { ApproveTokenModal } from "./ApproveTokenModal";
import { ERC20_ABI } from "../../lib/abis";
import { prepareContractWrite } from "../../utils/prepareContractWrite";

interface TxButtonProps {
  selectedSetToken: SupportedSetTokens;
  quotedToken: SupportedTokens;
  quotedTokenAmount: bigint;
  indexAmount: bigint;
  hasAllowance: boolean;
  isIssuing: boolean;
  disabled: boolean;
  onSuccess: () => void;
  onApprovalSuccess: () => void;
}

export const TxButton = ({
  selectedSetToken,
  quotedToken,
  quotedTokenAmount,
  indexAmount,
  hasAllowance,
  isIssuing,
  disabled,
  onSuccess,
  onApprovalSuccess,
}: TxButtonProps) => {
  const [writingTx, setWritingTx] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [approvalErrorMessage, setApprovalErrorMessage] = useState<string | null>(null);
  const { address: userAddress, chainId: connectedChainId } = useAccount();
  const configChainId = useChainId();
  const chains = useChains();
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  const chainId = connectedChainId ?? configChainId;
  const chainName = chains.find((c) => c.id === chainId)?.name || "Unsupported Network";

  const {
    writeContract,
    data: approvalHash,
    isPending: isApprovePending,
    error: approvalError,
    reset: resetWriteContract,
  } = useWriteContract();
  const { isLoading: isApprovalConfirming, isSuccess: isApprovalSuccess } = useWaitForTransactionReceipt({
    hash: approvalHash,
  });

  const handleTransaction = useCallback(async () => {
    setWritingTx(true);
    try {
      onSuccess();
    } catch (error) {
      console.error("Transaction failed:", error);
    } finally {
      setWritingTx(false);
    }
  }, [onSuccess]);

  useEffect(() => {
    if (isApprovalSuccess && writingTx && userAddress) {
      if (isIssuing) {
        saveTokenApproval(userAddress, TokenMetadata[quotedToken].address);
      } else {
        saveTokenApproval(userAddress, SetTokenMetadata[selectedSetToken].token);
      }

      setShowApprovalModal(false);
      setWritingTx(false);
      // Reset the writeContract state to clear stale transaction data
      // This prevents issues with subsequent transactions
      resetWriteContract();
      onApprovalSuccess();

      handleTransaction();
    }
  }, [
    isApprovalSuccess,
    writingTx,
    userAddress,
    isIssuing,
    quotedToken,
    selectedSetToken,
    onApprovalSuccess,
    handleTransaction,
    resetWriteContract,
  ]);

  useEffect(() => {
    if (approvalError && writingTx) {
      const errorMessage = approvalError.message?.toLowerCase() || "";
      const isUserRejection =
        errorMessage.includes("user rejected") ||
        errorMessage.includes("user denied") ||
        errorMessage.includes("user cancelled") ||
        errorMessage.includes("user canceled");

      if (!isUserRejection) {
        const shortMessage =
          "shortMessage" in approvalError ? String(approvalError.shortMessage) : approvalError.message;
        setApprovalErrorMessage(shortMessage || "Transaction failed. Please try again.");
      }
      setWritingTx(false);
      resetWriteContract();
    }
  }, [approvalError, writingTx, resetWriteContract]);

  const handleApprove = async (isUnlimited: boolean) => {
    if (!userAddress) return;

    setWritingTx(true);
    setApprovalErrorMessage(null);

    try {
      if (isDemoMode) {
        await approvalInDemoMode(userAddress);
      } else {
        await approvalOnChain(userAddress, isUnlimited);
      }
    } catch (error: unknown) {
      const errorMessage =
        error && typeof error === "object" && "message" in error ? String(error.message).toLowerCase() : "";
      const isUserRejection =
        errorMessage.includes("user rejected") ||
        errorMessage.includes("user denied") ||
        errorMessage.includes("user cancelled") ||
        errorMessage.includes("user canceled");

      if (isUserRejection) {
        console.log("Transaction cancelled by user");
      } else {
        const shortMessage =
          error && typeof error === "object" && "shortMessage" in error ? String(error.shortMessage) : undefined;
        const message = error && typeof error === "object" && "message" in error ? String(error.message) : undefined;
        const displayMessage = shortMessage || message || "Transaction failed. Please try again.";
        setApprovalErrorMessage(displayMessage);
        console.warn("Approval transaction failed:", displayMessage);
      }
      setWritingTx(false);
    }
  };

  const approvalOnChain = async (userAddress: string, isUnlimited: boolean) => {
    const settlerAddress = process.env.NEXT_PUBLIC_SETTLER_ADDRESS as `0x${string}`;
    if (!settlerAddress) {
      throw new Error("Settler contract address not configured");
    }

    if (!chainId) {
      throw new Error("No chain connected");
    }

    const tokenAddress = isIssuing
      ? (TokenMetadata[quotedToken].address as `0x${string}`)
      : (SetTokenMetadata[selectedSetToken].token as `0x${string}`);

    if (!tokenAddress) {
      throw new Error("Token contract address not found");
    }

    // Max uint256 for unlimited approval, or amount + 2% buffer for specific approval
    const approvalWithBuffer = amountToApprove + (amountToApprove * BigInt(2)) / BigInt(100);
    const approvalAmount = isUnlimited
      ? BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff")
      : approvalWithBuffer;

    // Prepare transaction with gas estimation using our configured RPC
    const prepared = await prepareContractWrite({
      chainId,
      account: userAddress as `0x${string}`,
      address: tokenAddress,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [settlerAddress, approvalAmount],
    });

    writeContract({
      ...prepared.request,
      type: prepared.type,
      gas: prepared.gas,
      maxFeePerGas: prepared.maxFeePerGas,
      maxPriorityFeePerGas: prepared.maxPriorityFeePerGas,
    });
  };

  const approvalInDemoMode = async (userAddress: string) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));

    if (isIssuing) {
      saveTokenApproval(userAddress, TokenMetadata[quotedToken].address);
    } else {
      saveTokenApproval(userAddress, SetTokenMetadata[selectedSetToken].token);
    }

    setShowApprovalModal(false);
    onApprovalSuccess();
  };

  const handleApproveButtonClick = () => {
    setShowApprovalModal(true);
  };

  const handleModalBack = () => {
    setShowApprovalModal(false);
    setApprovalErrorMessage(null);
    if (writingTx) {
      setWritingTx(false);
    }
    resetWriteContract();
  };

  const tokenToApprove = isIssuing ? quotedToken : selectedSetToken;
  // Use quotedTokenAmount when issuing (approving USDC), indexAmount when redeeming (approving CRYPTEX40)
  const amountToApprove = isIssuing ? quotedTokenAmount : indexAmount;
  const isApproving = writingTx || isApprovePending || isApprovalConfirming;

  if (!hasAllowance) {
    return (
      <>
        <Button
          onClick={handleApproveButtonClick}
          disabled={disabled || isApproving || !userAddress}
          isLoading={isApproving}
          className="w-full bg-purple-deep hover:bg-purple-vibrant"
          size="lg"
        >
          {isApproving ? `Approving ${tokenToApprove.toUpperCase()}` : `Approve ${tokenToApprove.toUpperCase()}`}
        </Button>

        {showApprovalModal && (
          <ApproveTokenModal
            token={tokenToApprove}
            amount={amountToApprove}
            isDemoMode={isDemoMode}
            chainName={chainName}
            isApproving={isApproving}
            error={approvalErrorMessage}
            onApprove={handleApprove}
            onBack={handleModalBack}
          />
        )}
      </>
    );
  }

  return (
    <Button
      onClick={handleTransaction}
      disabled={disabled || writingTx}
      isLoading={writingTx}
      className="w-full bg-purple-deep hover:bg-purple-vibrant"
      size="lg"
    >
      Request for Quote
    </Button>
  );
};
