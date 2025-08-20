"use client";

import { useState } from "react";
import { useAccount } from "wagmi";
import { Button } from "@cryptex/ui";
import { SupportedTokens, TokenMetadata, SupportedSetTokens, SetTokenMetadata } from "../../constants/tokens";
import { saveTokenApproval } from "../../utils/storage";

interface TxButtonProps {
  selectedSetToken: SupportedSetTokens;
  quotedToken: SupportedTokens;
  hasAllowance: boolean;
  isIssuing: boolean;
  disabled: boolean;
  onSuccess: () => void;
  onApprovalSuccess: () => void;
}

export const TxButton = ({
  selectedSetToken,
  quotedToken,
  hasAllowance,
  isIssuing,
  disabled,
  onSuccess,
  onApprovalSuccess,
}: TxButtonProps) => {
  const [writingTx, setWritingTx] = useState(false);
  const { address: userAddress } = useAccount();

  const handleTransaction = async () => {
    setWritingTx(true);
    try {
      if (isIssuing) {
        // For issue, we just trigger the navigation
        onSuccess();
      } else {
        // For redeem, we simulate the transaction as before
        await new Promise((resolve) => setTimeout(resolve, 2000));
        onSuccess();
      }
    } catch (error) {
      console.error("Transaction failed:", error);
    } finally {
      setWritingTx(false);
    }
  };

  const handleApprove = async () => {
    if (!userAddress) return;

    setWritingTx(true);
    try {
      // Simulate approval
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Save approval to localStorage
      if (isIssuing) {
        saveTokenApproval(userAddress, TokenMetadata[quotedToken].address);
      } else {
        saveTokenApproval(userAddress, SetTokenMetadata[selectedSetToken].token);
      }
      onApprovalSuccess();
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
        disabled={disabled || writingTx || !userAddress}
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
