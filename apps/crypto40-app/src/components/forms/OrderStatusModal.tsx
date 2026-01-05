import { Modal } from "@cryptex/ui";
import { Order as PrismaOrder, OrderType, Prisma } from "@prisma/client";
import { useMemo, useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TokenMetadata, SetTokenMetadata, SupportedTokens } from "../../constants/tokens";
import { SmartFormatter } from "../../utils/bigint";
import CircularProgress from "../CircularProgress";
import ConfirmationModal from "./ConfirmationModal";
import { useQueryClient } from "@tanstack/react-query";
import { useAccount } from "wagmi";
import { useOrderStatus } from "../../hooks/useOrderStatus";
import { isInDemoMode, type OrderStatus } from "../../services/orders";

interface Order extends Omit<PrismaOrder, "tokenSent" | "tokenReceived"> {
  tokenSent: string;
  tokenReceived: string;
  tokenReceivedAmount: Prisma.Decimal;
  tokenReceivedAddress: string;
  orderId?: string;
}

interface OrderStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order;
}

interface StepInfo {
  title: string;
  description: string;
  status: "completed" | "current" | "upcoming";
  progress?: number;
  delay: number;
}

const OrderStatusModal = ({ isOpen, onClose, order }: OrderStatusModalProps) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [currentStepProgress, setCurrentStepProgress] = useState(0);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const isDemoMode = isInDemoMode();
  const queryClient = useQueryClient();
  const { address } = useAccount();

  // Demo mode: use database UUID (order.id)
  // Non-demo mode: use on-chain orderId (order.orderId)
  const statusOrderId = isDemoMode ? order.id : order.orderId;
  const { status: onChainStatus } = useOrderStatus(isOpen && statusOrderId ? statusOrderId : null, !isDemoMode);

  const stepData: StepInfo[] = useMemo(
    () => [
      {
        title: "Order Created",
        description: "Your order has been created and is open for filling",
        status: "upcoming",
        delay: 2,
        contractStatus: "OPEN",
      },
      {
        title: "Order Taken",
        description: "Market makers have taken your order",
        status: "upcoming",
        delay: 2,
        contractStatus: "TAKEN",
      },
      {
        title: "Order Completed",
        description: "Order has been successfully executed and settled",
        status: "upcoming",
        delay: 2,
        contractStatus: "COMPLETED",
      },
    ],
    [],
  );

  // Map on-chain status to step index
  const getStepIndexFromStatus = useCallback((status: OrderStatus | null): number => {
    if (!status) return 0;
    switch (status) {
      case "OPEN":
        return 0;
      case "TAKEN":
      case "FILLING":
        return 1;
      case "COMPLETED":
        return 3;
      case "CANCELLED":
      case "EXPIRED":
        return -1;
      default:
        return 0;
    }
  }, []);

  // Check if order is expired or cancelled
  const isTerminalFailure = onChainStatus === "EXPIRED" || onChainStatus === "CANCELLED";

  // On-chain mode: Update step based on real status
  useEffect(() => {
    if (!isDemoMode && onChainStatus) {
      const stepIndex = getStepIndexFromStatus(onChainStatus);
      if (stepIndex >= 0) {
        setCurrentStepIndex(stepIndex);
        setCurrentStepProgress(0);
      }
      if (onChainStatus === "COMPLETED") {
        setTimeout(() => setShowConfirmation(true), 1000);
      }
    }
  }, [isDemoMode, onChainStatus, getStepIndexFromStatus]);

  // Demo mode: Simulated progress
  useEffect(() => {
    if (!isDemoMode) return;

    if (!isOpen) {
      setCurrentStepIndex(0);
      setCurrentStepProgress(0);
      setShowConfirmation(false);
      return;
    }

    if (currentStepIndex >= stepData.length) {
      const timer = setTimeout(() => {
        setShowConfirmation(true);
      }, 1000);
      return () => clearTimeout(timer);
    }

    const currentStep = stepData[currentStepIndex];
    const stepDuration = currentStep.delay * 1000;
    const startTime = Date.now();
    let completionTimer: ReturnType<typeof setTimeout> | null = null;

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min((elapsed / stepDuration) * 100, 100);

      if (progress >= 100) {
        clearInterval(interval);
        setCurrentStepProgress(100);

        if (currentStepIndex === stepData.length - 1) {
          completionTimer = setTimeout(() => {
            updateOrderStatus("COMPLETED");
            setCurrentStepIndex((prev) => prev + 1);
          }, 500);
        } else {
          completionTimer = setTimeout(() => {
            setCurrentStepIndex((prev) => prev + 1);
            setCurrentStepProgress(0);
            updateOrderStatus(currentStepIndex === 0 ? "TAKEN" : "COMPLETED");
          }, 500);
        }
      } else {
        setCurrentStepProgress(progress);
      }
    }, 50);

    return () => {
      clearInterval(interval);
      if (completionTimer) clearTimeout(completionTimer);
    };
  }, [isOpen, currentStepIndex, stepData.length, order.id, isDemoMode]);

  // Demo mode only: Update order status via API
  const updateOrderStatus = async (newStatus: string) => {
    if (!isDemoMode) return;

    try {
      const response = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        console.error("Failed to update order status");
        return;
      }

      // Updating user's balance (For demo only)
      if (newStatus === "COMPLETED") {
        const bankResponse = await fetch("/api/bank", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userAddress: order.orderTo,
            amountToAdd: order.tokenReceivedAmount.toString(),
            tokenReceived: order.tokenReceived,
            tokenSentAmount: order.tokenSentAmount.toString(),
            tokenSent: order.tokenSent,
          }),
        });

        if (!bankResponse.ok) {
          console.error("Failed to update bank holdings");
        } else {
          await queryClient.invalidateQueries({
            queryKey: ["bankBalances", address],
          });
        }
      }
    } catch (error) {
      console.error("Error updating order status:", error);
    }
  };

  const formatTokenAmount = (amount: Prisma.Decimal, tokenSymbol: string) => {
    const lowerSymbol = tokenSymbol.toLowerCase() as SupportedTokens | "crypto40";
    const decimals =
      lowerSymbol === "crypto40"
        ? SetTokenMetadata.crypto40.decimals
        : TokenMetadata[lowerSymbol as SupportedTokens].decimals;

    let formatted: string;
    const amountStr = amount.toString();
    const isDecimalString = amountStr.includes(".");

    if (isDemoMode || isDecimalString) {
      formatted = parseFloat(amountStr).toLocaleString(undefined, {
        style: "decimal",
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      });
    } else {
      // On-chain mode (BigInt)
      try {
        const amountBigInt = BigInt(amountStr);
        const rawFormatted = SmartFormatter.formatForDisplay(amountBigInt, decimals, false);
        const num = parseFloat(rawFormatted);
        formatted = isNaN(num)
          ? rawFormatted
          : num.toLocaleString(undefined, {
              style: "decimal",
              minimumFractionDigits: 0,
              maximumFractionDigits: 2,
            });
      } catch (error) {
        console.error("Error converting to BigInt:", error);
        formatted = parseFloat(amountStr).toLocaleString(undefined, {
          style: "decimal",
          minimumFractionDigits: 0,
          maximumFractionDigits: 2,
        });
      }
    }

    return formatted;
  };

  const steps = useMemo((): StepInfo[] => {
    const allSteps = stepData.map((step, index) => {
      const isLastStep = index === stepData.length - 1;
      const isLastStepComplete = isLastStep && currentStepIndex === index && currentStepProgress >= 100;

      return {
        ...step,
        status:
          index < currentStepIndex || isLastStepComplete
            ? ("completed" as const)
            : index === currentStepIndex
              ? ("current" as const)
              : ("upcoming" as const),
        progress: index === currentStepIndex && !isLastStepComplete ? currentStepProgress : undefined,
      };
    });

    return allSteps;
  }, [currentStepIndex, currentStepProgress, stepData.length]);

  return (
    <>
      <Modal isOpen={isOpen && !showConfirmation} onClose={onClose} title="Order Status" size="md">
        <AnimatePresence mode="wait">
          {isOpen && !showConfirmation && isTerminalFailure && (
            <motion.div
              className="space-y-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.3 }}
            >
              <motion.div
                className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 }}
              >
                <div className="flex items-center space-x-3">
                  <div className="flex-shrink-0">
                    <svg className="h-6 w-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
                      Order {onChainStatus === "EXPIRED" ? "Expired" : "Cancelled"}
                    </h3>
                    <p className="mt-1 text-sm text-red-700 dark:text-red-300">
                      {onChainStatus === "EXPIRED"
                        ? "This order has expired because it was not taken by a market maker before the deadline."
                        : "This order has been cancelled."}
                    </p>
                  </div>
                </div>
              </motion.div>

              <motion.div
                className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
              >
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {order.type === OrderType.ISSUE ? "Issuing" : "Redeeming"}
                    </span>
                    <div className="flex items-center space-x-1">
                      <img
                        src={
                          order.tokenReceived.toLowerCase() === "crypto40"
                            ? SetTokenMetadata.crypto40.icon
                            : TokenMetadata[order.tokenReceived.toLowerCase() as SupportedTokens]?.icon
                        }
                        alt={order.tokenReceived}
                        className="w-4 h-4 rounded-full"
                      />
                      <span className="font-medium line-through text-gray-500">
                        {formatTokenAmount(order.tokenReceivedAmount, order.tokenReceived)}{" "}
                        {order.tokenReceived.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Your deposited funds will be returned to your wallet.
                  </p>
                </div>
              </motion.div>

              <motion.button
                className="w-full py-3 px-4 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-white rounded-lg font-medium transition-colors"
                onClick={onClose}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                Close
              </motion.button>
            </motion.div>
          )}

          {isOpen && !showConfirmation && !isTerminalFailure && (
            <motion.div
              className="space-y-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.3 }}
            >
              <motion.div
                className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
              >
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {order.type === OrderType.ISSUE ? "Issuing" : "Redeeming"}
                    </span>
                    <div className="flex items-center space-x-1">
                      <img
                        src={
                          order.tokenReceived.toLowerCase() === "crypto40"
                            ? SetTokenMetadata.crypto40.icon
                            : TokenMetadata[order.tokenReceived.toLowerCase() as SupportedTokens]?.icon
                        }
                        alt={order.tokenReceived}
                        className="w-4 h-4 rounded-full"
                      />
                      <span className="font-medium">
                        {formatTokenAmount(order.tokenReceivedAmount, order.tokenReceived)}{" "}
                        {order.tokenReceived.toUpperCase()}
                      </span>
                    </div>
                    <span className="text-gray-600 dark:text-gray-400">for</span>
                    <div className="flex items-center space-x-1">
                      <img
                        src={
                          order.tokenSent.toLowerCase() === "crypto40"
                            ? SetTokenMetadata.crypto40.icon
                            : TokenMetadata[order.tokenSent.toLowerCase() as SupportedTokens]?.icon
                        }
                        alt={order.tokenSent}
                        className="w-4 h-4 rounded-full"
                      />
                      <span className="font-medium">
                        {formatTokenAmount(order.tokenSentAmount, order.tokenSent)} {order.tokenSent.toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <motion.div
                    className="text-sm"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.4 }}
                  >
                    <span className="text-gray-500 dark:text-gray-400">Transaction Hash: </span>
                    <button
                      className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 underline cursor-pointer font-mono"
                      onClick={() => {
                        navigator.clipboard?.writeText(order.transactionId);
                      }}
                    >
                      {order.transactionId.slice(0, 6)}...{order.transactionId.slice(-4)}
                    </button>
                  </motion.div>
                </div>
              </motion.div>

              <div className="space-y-4">
                {steps.map((step, index) => (
                  <motion.div
                    key={step.title}
                    className="relative"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + index * 0.1 }}
                  >
                    {index < steps.length - 1 && (
                      <motion.div
                        className={`absolute left-[15px] top-[30px] w-0.5 h-full -ml-px
                          ${step.status === "completed" ? "bg-purple-deep" : "bg-gray-300 dark:bg-gray-700"}`}
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{ duration: 0.4, delay: 0.5 + index * 0.1 }}
                      />
                    )}

                    <div className="relative flex items-start group">
                      <motion.div
                        className={`flex h-8 w-8 items-center justify-center rounded-full
                          ${
                            step.status === "completed"
                              ? "bg-purple-deep"
                              : step.status === "current"
                                ? "bg-transparent"
                                : "bg-gray-200 dark:bg-gray-800"
                          }`}
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{
                          type: "spring",
                          stiffness: 260,
                          damping: 20,
                          delay: 0.4 + index * 0.1,
                        }}
                      >
                        {step.status === "completed" ? (
                          <motion.svg
                            className="h-5 w-5 text-white bg-purple-deep"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                            initial={{ pathLength: 0, opacity: 0 }}
                            animate={{ pathLength: 1, opacity: 1 }}
                            transition={{ duration: 0.3, delay: 0.5 + index * 0.1 }}
                          >
                            <path
                              fillRule="evenodd"
                              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                              clipRule="evenodd"
                            />
                          </motion.svg>
                        ) : step.status === "current" ? (
                          <CircularProgress progress={step.progress || 0} animated />
                        ) : (
                          <motion.div
                            className="h-2.5 w-2.5 rounded-full bg-gray-400 dark:bg-gray-600"
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: 0.5 + index * 0.1 }}
                          />
                        )}
                      </motion.div>

                      <motion.div
                        className="ml-4 min-w-0 flex-1"
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.4 + index * 0.1 }}
                      >
                        <div className="text-sm font-medium text-gray-900 dark:text-white">{step.title}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">{step.description}</div>
                      </motion.div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Modal>

      {isOpen && showConfirmation && <ConfirmationModal isOpen={true} onClose={onClose} order={order} />}
    </>
  );
};

export default OrderStatusModal;
