"use client";

import { useState, useEffect } from "react";
import { IssueForm } from "./forms/IssueForm";
import { ConfirmOrder } from "./forms/ConfirmOrder";
import { SupportedTokens, SupportedSetTokens } from "../constants/tokens";
import { NavigationBar } from "./NavigationBar";

type NavigationState = TradeActions | "confirm";

enum TradeActions {
  issue = "issue",
  redeem = "redeem",
  info = "info",
}

interface OrderDetails {
  indexAmount: bigint;
  quotedTokenAmount: bigint;
  selectedSetToken: SupportedSetTokens;
  quotedToken: SupportedTokens;
  priceOneSetToken: number;
  action: TradeActions;
}

export default function HomePage() {
  const [navigationState, setNavigationState] = useState<NavigationState>(TradeActions.issue);
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);
  const [shouldClearForm, setShouldClearForm] = useState(false);
  const [shouldRefreshBalances, setShouldRefreshBalances] = useState(false);

  const handleNavigateToConfirm = (details: OrderDetails) => {
    setOrderDetails(details);
    setNavigationState("confirm");
  };

  const handleNavigateBack = (shouldClear: boolean = false, action?: TradeActions) => {
    if (shouldClear) {
      setOrderDetails(null);
      setNavigationState(action || TradeActions.issue);
    } else {
      setNavigationState(action || orderDetails?.action || TradeActions.issue);
    }
    setShouldClearForm(shouldClear);
    setShouldRefreshBalances(shouldClear);
  };

  useEffect(() => {
    if (shouldClearForm) {
      const timer = setTimeout(() => setShouldClearForm(false), 100);
      return () => clearTimeout(timer);
    }
  }, [shouldClearForm]);

  useEffect(() => {
    if (shouldRefreshBalances) {
      const timer = setTimeout(() => setShouldRefreshBalances(false), 100);
      return () => clearTimeout(timer);
    }
  }, [shouldRefreshBalances]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      <NavigationBar />
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          {navigationState === "issue" || navigationState === "redeem" ? (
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
              initialAction={orderDetails?.action || navigationState}
              shouldClearForm={shouldClearForm}
              shouldRefreshBalances={shouldRefreshBalances}
            />
          ) : navigationState === "confirm" && orderDetails ? (
            <ConfirmOrder onBack={handleNavigateBack} orderDetails={orderDetails} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
