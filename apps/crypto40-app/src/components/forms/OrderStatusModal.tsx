import { Modal } from "@cryptex/ui";
import { Order, OrderType, Prisma } from "@prisma/client";
import { useMemo, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { formatUnits } from "viem";
import { TokenMetadata, SetTokenMetadata } from "../../constants/tokens";
import { SmartFormatter } from "../../utils/bigint";
import CircularProgress from "../CircularProgress";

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
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  const stepData: StepInfo[] = [
    {
      title: "Order Created",
      description: "Your order has been created and is open for filling",
      status: "upcoming",
      delay: 2,
    },
    {
      title: "Order Filling",
      description: "Market makers are processing your order",
      status: "upcoming",
      delay: 3,
    },
    {
      title: "Order Filled",
      description: "Market makers have filled your order",
      status: "upcoming",
      delay: 2,
    },
    {
      title: "Order Settlement",
      description: "Order is being settled on-chain",
      status: "upcoming",
      delay: 3,
    },
    {
      title: "Completed",
      description: "Order has been successfully executed and settled",
      status: "upcoming",
      delay: 1,
    },
  ];

  useEffect(() => {
    if (!isOpen) {
      setCurrentStepIndex(0);
      setCurrentStepProgress(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    if (currentStepIndex >= stepData.length) {
      return;
    }

    const currentStep = stepData[currentStepIndex];
    const stepDuration = currentStep.delay * 1000;

    if (currentStepIndex === stepData.length - 1 && stepDuration === 0) {
      setCurrentStepProgress(100);
      return;
    }

    const startTime = Date.now();
    const intervalId = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min((elapsed / stepDuration) * 100, 100);
      setCurrentStepProgress(progress);

      if (progress >= 100) {
        clearInterval(intervalId);
        setTimeout(() => {
          setCurrentStepIndex((prev) => prev + 1);
          setCurrentStepProgress(0);

          if (currentStepIndex === 0) {
            updateOrderStatus("FILLING");
          } else if (currentStepIndex === 1) {
            updateOrderStatus("FILLED");
          } else if (currentStepIndex === 2) {
            updateOrderStatus("FILLED");
          } else if (currentStepIndex === 3) {
            updateOrderStatus("COMPLETED");
          }
        }, 200);
      }
    }, 50);

    return () => {
      clearInterval(intervalId);
    };
  }, [isOpen, currentStepIndex]);

  const updateOrderStatus = async (newStatus: string) => {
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
      if (newStatus === "COMPLETED" && order.type === OrderType.ISSUE) {
        const bankResponse = await fetch("/api/bank", {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userAddress: order.orderTo,
            amountToAdd: order.amountReceived.toString(),
            tokenSentAmount: order.tokenSentAmount.toString(),
            tokenSent: order.tokenSent,
          }),
        });

        if (!bankResponse.ok) {
          console.error("Failed to update bank holdings");
        }
      }
    } catch (error) {
      console.error("Error updating order status:", error);
    }
  };

  const formatTokenAmount = (amount: Prisma.Decimal | bigint, tokenSymbol: string) => {
    try {
      let decimals: number;

      if (tokenSymbol.toLowerCase() === "usdc") {
        decimals = TokenMetadata.usdc.decimals;
      } else if (tokenSymbol.toLowerCase() === "crypto40") {
        decimals = SetTokenMetadata.crypto40.decimals;
      } else {
        // Default is 18 decimals
        decimals = 18;
      }

      const amountBigInt = typeof amount === "bigint" ? amount : BigInt(amount.toString());

      if (isDemoMode) {
        return SmartFormatter.formatForDisplay(amountBigInt, decimals, true);
      } else {
        const formatted = formatUnits(amountBigInt, decimals);
        return parseFloat(formatted)
          .toFixed(6)
          .replace(/\.?0+$/, "");
      }
    } catch (error) {
      console.log("Error formatting token amount:", error);
      return amount.toString();
    }
  };

  const steps = useMemo((): StepInfo[] => {
    const allSteps = stepData.map((step, index) => ({
      ...step,
      status:
        index < currentStepIndex
          ? ("completed" as const)
          : index === currentStepIndex
            ? ("current" as const)
            : ("upcoming" as const),
      progress: index === currentStepIndex ? currentStepProgress : undefined,
    }));

    return allSteps;
  }, [currentStepIndex, currentStepProgress]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Order Status" size="md">
      <AnimatePresence>
        {isOpen && (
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
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {order.type === OrderType.ISSUE ? "Issuing" : "Redeeming"}
                  </span>
                  <span className="font-medium">
                    {formatTokenAmount(
                      order.amountReceived,
                      order.type === OrderType.ISSUE ? "Crypto40" : order.tokenSent,
                    )}{" "}
                    {order.type === OrderType.ISSUE ? "Crypto40" : order.tokenSent}
                  </span>
                  <span className="text-gray-600 dark:text-gray-400">for</span>
                  <span className="font-medium">
                    {formatTokenAmount(order.tokenSentAmount, order.tokenSent)} {order.tokenSent}
                  </span>
                </div>
                <motion.div
                  className="text-sm text-gray-500 dark:text-gray-400"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4 }}
                >
                  TX: {order.transactionId.slice(0, 6)}...{order.transactionId.slice(-4)}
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
                        ${step.status === "completed" ? "bg-blue-500" : "bg-gray-300 dark:bg-gray-700"}`}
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
                            ? "bg-blue-500"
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
                          className="h-5 w-5 text-white"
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
                        <CircularProgress progress={step.progress || 0} />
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
  );
};

export default OrderStatusModal;
