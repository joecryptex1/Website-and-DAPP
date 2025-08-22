import { Modal } from "@cryptex/ui";
import { Order, OrderStatus, OrderType, Prisma } from "@prisma/client";
import { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { formatUnits } from "viem";
import { TokenMetadata, SetTokenMetadata } from "../../constants/tokens";

interface OrderStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order;
}

interface StepInfo {
  title: string;
  description: string;
  status: "completed" | "current" | "upcoming";
}

const OrderStatusModal = ({ isOpen, onClose, order }: OrderStatusModalProps) => {
  // Format token amounts with proper decimals
  const formatTokenAmount = (amount: Prisma.Decimal | bigint, tokenSymbol: string) => {
    try {
      let decimals: number;

      // Determine decimals based on token symbol
      if (tokenSymbol.toLowerCase() === "usdc") {
        decimals = TokenMetadata.usdc.decimals;
      } else if (tokenSymbol.toLowerCase() === "crypto40") {
        decimals = SetTokenMetadata.crypto40.decimals;
      } else {
        // Default to 18 decimals for unknown tokens
        decimals = 18;
      }

      // Convert Decimal to bigint if needed
      const amountBigInt = typeof amount === "bigint" ? amount : BigInt(amount.toString());

      const formatted = formatUnits(amountBigInt, decimals);
      // Format to remove trailing zeros but keep up to 6 decimal places
      return parseFloat(formatted)
        .toFixed(6)
        .replace(/\.?0+$/, "");
    } catch (error) {
      console.warn("Error formatting token amount:", error);
      return amount.toString();
    }
  };

  // Generate steps based on order status
  const steps = useMemo((): StepInfo[] => {
    const allSteps: StepInfo[] = [
      {
        title: "Order Created",
        description: "Your order has been created and is open for filling",
        status: "upcoming",
      },
      {
        title: "Order Filling",
        description: "Market makers are processing your order",
        status: "upcoming",
      },
      {
        title: "Order Filled",
        description: "Market makers have filled your order",
        status: "upcoming",
      },
      {
        title: "Order Settlement",
        description: "Order is being settled on-chain",
        status: "upcoming",
      },
      {
        title: "Completed",
        description: "Order has been successfully executed and settled",
        status: "upcoming",
      },
    ];

    // Update step statuses based on current order status
    switch (order.status) {
      case OrderStatus.OPEN:
        allSteps[0].status = "completed";
        allSteps[1].status = "current";
        break;
      case OrderStatus.FILLING:
        allSteps[0].status = "completed";
        allSteps[1].status = "completed";
        allSteps[2].status = "current";
        break;
      case OrderStatus.FILLED:
        allSteps[0].status = "completed";
        allSteps[1].status = "completed";
        allSteps[2].status = "completed";
        allSteps[3].status = "current";
        break;
      case OrderStatus.COMPLETED:
        allSteps.forEach((step) => (step.status = "completed"));
        break;
      case OrderStatus.CANCELLED:
        // Show all steps as completed up to the point of cancellation
        for (let i = 0; i < allSteps.length; i++) {
          if (i < steps.findIndex((s) => s.status === "current")) {
            allSteps[i].status = "completed";
          }
        }
        break;
      case OrderStatus.EXPIRED:
        // Similar to cancelled, show progress up to expiration
        for (let i = 0; i < allSteps.length; i++) {
          if (i < steps.findIndex((s) => s.status === "current")) {
            allSteps[i].status = "completed";
          }
        }
        break;
      default:
        // Handle any unexpected status gracefully
        allSteps[0].status = "current";
        break;
    }

    return allSteps;
  }, [order.status]);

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
            {/* Transaction Details */}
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
                    {formatTokenAmount(order.tokenSentAmount, order.tokenSent)} {order.tokenSent}
                  </span>
                  <span className="text-gray-600 dark:text-gray-400">for</span>
                  <span className="font-medium">
                    {formatTokenAmount(
                      order.amountReceived,
                      order.type === OrderType.ISSUE ? "Crypto40" : order.tokenSent,
                    )}{" "}
                    {order.type === OrderType.ISSUE ? "Crypto40" : order.tokenSent}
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

            {/* Steps */}
            <div className="space-y-4">
              {steps.map((step, index) => (
                <motion.div
                  key={step.title}
                  className="relative"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + index * 0.1 }}
                >
                  {/* Connector Line */}
                  {index < steps.length - 1 && (
                    <motion.div
                      className={`absolute left-[15px] top-[30px] w-0.5 h-full -ml-px
                        ${step.status === "completed" ? "bg-blue-500" : "bg-gray-300 dark:bg-gray-700"}`}
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: 0.4, delay: 0.5 + index * 0.1 }}
                    />
                  )}

                  {/* Step */}
                  <div className="relative flex items-start group">
                    {/* Status Circle */}
                    <motion.div
                      className={`flex h-8 w-8 items-center justify-center rounded-full
                        ${
                          step.status === "completed"
                            ? "bg-blue-500"
                            : step.status === "current"
                              ? "bg-blue-200 dark:bg-blue-900"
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
                      ) : (
                        <motion.div
                          className={`h-2.5 w-2.5 rounded-full
                            ${step.status === "current" ? "bg-blue-600" : "bg-gray-400 dark:bg-gray-600"}`}
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ delay: 0.5 + index * 0.1 }}
                        />
                      )}
                    </motion.div>

                    {/* Step Content */}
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
