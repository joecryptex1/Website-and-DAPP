"use client";

import { useState, useEffect, useCallback } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useChainId, useConfig } from "wagmi";
import { Button } from "@cryptex/ui";
import { SupportedTokens, TokenMetadata, SupportedSetTokens, SetTokenMetadata } from "../../constants/tokens";
import { saveTokenApproval } from "../../utils/storage";
import { ApproveTokenModal } from "./ApproveTokenModal";

const ERC20_ABI = [
  {
    inputs: [
      { name: "spender", type: "address" },
      { name: "value", type: "uint256" },
    ],
    name: "approve",
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "nonpayable",
    type: "function",
  },
] as const;

interface TxButtonProps {
  selectedSetToken: SupportedSetTokens;
  quotedToken: SupportedTokens;
  quotedTokenAmount: bigint;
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
  hasAllowance,
  isIssuing,
  disabled,
  onSuccess,
  onApprovalSuccess,
}: TxButtonProps) => {
  const [writingTx, setWritingTx] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [isUnlimitedApproval, setIsUnlimitedApproval] = useState(false);
  const { address: userAddress } = useAccount();
  const chainId = useChainId();
  const config = useConfig();
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  const chainName = config.chains.find((chain) => chain.id === chainId)?.name || "Unknown";

  const { writeContract, data: approvalHash, isPending: isApprovePending, error: approvalError } = useWriteContract();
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
      onApprovalSuccess();

      // Automatically proceed to the next transaction after approval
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
  ]);

  useEffect(() => {
    if (approvalError && writingTx) {
      setWritingTx(false);
    }
  }, [approvalError, writingTx]);

  const handleApprove = async (isUnlimited: boolean) => {
    if (!userAddress) return;

    setIsUnlimitedApproval(isUnlimited);
    console.log("DBG:", isUnlimited, isUnlimitedApproval);

    setWritingTx(true);
    try {
      if (isDemoMode) {
        await approvalInDemoMode(userAddress);
      } else {
        await approvalOnChain(userAddress, isUnlimited);
      }
    } catch (error: unknown) {
      // User rejected the transaction or it failed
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
          error && typeof error === "object" && "shortMessage" in error ? error.shortMessage : undefined;
        const message = error && typeof error === "object" && "message" in error ? error.message : undefined;
        console.warn("Approval transaction failed:", shortMessage || message || error);
      }
      setWritingTx(false);
    }
  };

  const approvalOnChain = async (userAddress: string, isUnlimited: boolean) => {
    const settlerAddress = process.env.NEXT_PUBLIC_SETTLER_ADDRESS as `0x${string}`;
    if (!settlerAddress) {
      throw new Error("Settler contract address not configured");
    }

    // Determine the token contract address based on whether we're issuing or redeeming
    const tokenAddress = isIssuing
      ? (TokenMetadata[quotedToken].address as `0x${string}`)
      : (SetTokenMetadata[selectedSetToken].token as `0x${string}`);

    if (!tokenAddress) {
      throw new Error("Token contract address not found");
    }

    // Determine approval amount: unlimited (max uint256) or exact amount needed
    // Max uint256 = 2^256 - 1 = 115792089237316195423570985008687907853269984665640564039457584007913129639935n
    const approvalAmount = isUnlimited
      ? BigInt("0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff")
      : quotedTokenAmount;

    console.log("Approving token:", {
      tokenAddress,
      spender: settlerAddress,
      amount: approvalAmount.toString(),
      isUnlimited,
    });

    await writeContract({
      address: tokenAddress,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [settlerAddress, approvalAmount],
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
    if (writingTx) {
      setWritingTx(false);
    }
  };

  const tokenToApprove = isIssuing ? quotedToken : selectedSetToken;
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
            chainName={chainName}
            isApproving={isApproving}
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
