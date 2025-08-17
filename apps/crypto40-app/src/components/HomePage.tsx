"use client";

import { useState } from "react";
import { IssueForm } from "./forms/IssueForm";
import { ConfirmOrder } from "./forms/ConfirmOrder";
import { ConnectButton } from "./web3/wallet/ConnectButton";
import { SupportedTokens, SupportedSetTokens } from "../constants/tokens";

type NavigationState = "issue" | "confirm";

interface OrderDetails {
  indexAmount: bigint;
  quotedTokenAmount: bigint;
  selectedSetToken: SupportedSetTokens;
  quotedToken: SupportedTokens;
}

export default function HomePage() {
  const [navigationState, setNavigationState] = useState<NavigationState>("issue");
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);

  const handleNavigateToConfirm = (details: OrderDetails) => {
    setOrderDetails(details);
    setNavigationState("confirm");
  };

  const handleNavigateBack = () => {
    setNavigationState("issue");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <div className="flex justify-end mb-8">
            <ConnectButton />
          </div>
          {navigationState === "issue" ? (
            <IssueForm
              onNavigateToConfirm={handleNavigateToConfirm}
              initialValues={
                orderDetails
                  ? {
                      indexAmount: orderDetails.indexAmount,
                      quotedTokenAmount: orderDetails.quotedTokenAmount,
                      quotedToken: orderDetails.quotedToken,
                    }
                  : undefined
              }
            />
          ) : orderDetails ? (
            <ConfirmOrder onBack={handleNavigateBack} orderDetails={orderDetails} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
