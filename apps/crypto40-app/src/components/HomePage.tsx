"use client";

import { useState, useEffect } from "react";
import { IssueForm } from "./forms/IssueForm";
import { ConfirmOrder } from "./forms/ConfirmOrder";
import { SupportedTokens, SupportedSetTokens } from "../constants/tokens";
import Dashboard from "./Dashboard";
import { NavigationBar } from "./NavigationBar";

type NavigationState = TradeActions | "confirm" | "dashboard";

export enum TradeActions {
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
  const [navigationState, setNavigationState] = useState<NavigationState>("dashboard");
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
      setNavigationState(action || "dashboard");
    } else {
      setNavigationState(action || orderDetails?.action || "dashboard");
    }
    setShouldClearForm(shouldClear);
    setShouldRefreshBalances(shouldClear);
  };

  const handleNavigateToHome = () => {
    setNavigationState("dashboard");
  };

  const handleNavigateToIssue = () => {
    setNavigationState(TradeActions.issue);
  };

  const handleNavigateToRedeem = () => {
    setNavigationState(TradeActions.redeem);
  };

  const getActiveTab = (): "home" | "issue" | "redeem" => {
    if (navigationState === "dashboard") return "home";
    if (navigationState === TradeActions.issue) return "issue";
    if (navigationState === TradeActions.redeem) return "redeem";
    return "home"; // fallback for confirm state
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
      <NavigationBar
        onHomeClick={handleNavigateToHome}
        onIssueClick={handleNavigateToIssue}
        onRedeemClick={handleNavigateToRedeem}
        activeTab={getActiveTab()}
      />
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          {navigationState === "dashboard" ? (
            <Dashboard onNavigateToIssue={handleNavigateToIssue} />
          ) : navigationState === TradeActions.issue || navigationState === TradeActions.redeem ? (
            <IssueForm
              onNavigateToConfirm={handleNavigateToConfirm}
              onNavigateBack={() => setNavigationState("dashboard")}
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
