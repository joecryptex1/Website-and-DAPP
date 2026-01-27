import { Modal } from "@cryptex/ui";
import { Order as PrismaOrder, Prisma } from "@prisma/client";
import { motion } from "framer-motion";
import { TokenMetadata, SetTokenMetadata, SupportedTokens } from "../../constants/tokens";
import { SmartFormatter } from "../../utils/bigint";
import { isInDemoMode } from "../../services/orders";

interface Order extends Omit<PrismaOrder, "tokenSent" | "tokenReceived"> {
  tokenSent: string;
  tokenReceived: string;
  tokenReceivedAmount: Prisma.Decimal;
  tokenReceivedAddress: string;
}

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order;
}

const ConfirmationModal = ({ isOpen, onClose, order }: ConfirmationModalProps) => {
  const isDemoMode = isInDemoMode();

  const formatTokenAmount = (amount: Prisma.Decimal, tokenSymbol: string) => {
    const lowerSymbol = tokenSymbol.toLowerCase() as SupportedTokens | "crypto40" | "cryptex40";
    const decimals =
      lowerSymbol === "crypto40" || lowerSymbol === "cryptex40"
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

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Transaction completed!" size="md">
      <motion.div
        className="space-y-8"
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      >
        {/* Success Icon */}
        <div className="flex justify-center">
          <motion.div
            className="bg-green-100 dark:bg-green-900 rounded-full p-4"
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 20,
              delay: 0.2,
            }}
          >
            <motion.svg
              className="h-12 w-12 text-green-600 dark:text-green-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.8, delay: 0.5 }}
            >
              <motion.path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 0.8, delay: 0.5 }}
              />
            </motion.svg>
          </motion.div>
        </div>

        {/* Transaction Details */}
        <motion.div
          className="bg-gray-50 dark:bg-gray-900 rounded-lg p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-400">You sold</span>
              <div className="flex items-center space-x-2">
                <img
                  src={
                    order.tokenSent.toLowerCase() === "crypto40" || order.tokenSent.toLowerCase() === "cryptex40"
                      ? SetTokenMetadata.crypto40.icon
                      : TokenMetadata[order.tokenSent.toLowerCase() as SupportedTokens]?.icon
                  }
                  alt={order.tokenSent}
                  className="w-6 h-6 rounded-full"
                />
                <span className="font-medium text-lg">
                  {formatTokenAmount(order.tokenSentAmount, order.tokenSent)} {order.tokenSent.toUpperCase()}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-400">You received</span>
              <div className="flex items-center space-x-2">
                <img
                  src={
                    order.tokenReceived.toLowerCase() === "crypto40" ||
                    order.tokenReceived.toLowerCase() === "cryptex40"
                      ? SetTokenMetadata.crypto40.icon
                      : TokenMetadata[order.tokenReceived.toLowerCase() as SupportedTokens]?.icon
                  }
                  alt={order.tokenReceived}
                  className="w-6 h-6 rounded-full"
                />
                <span className="font-medium text-lg">
                  {formatTokenAmount(order.tokenReceivedAmount, order.tokenReceived)}{" "}
                  {order.tokenReceived.toUpperCase()}
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Market Makers Section */}
        <motion.div
          className="bg-gray-50 dark:bg-gray-900 rounded-lg p-6"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <h3 className="text-lg font-semibold mb-4">Market Makers</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between bg-white dark:bg-gray-800 p-3 rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="bg-purple-100 dark:bg-purple-900 p-2 rounded-full">
                  <span className="text-purple-600 dark:text-purple-400 font-semibold">1</span>
                </div>
                <span className="font-medium">MM 1</span>
              </div>
              <span className="text-green-600 dark:text-green-400 font-medium">Winning solver</span>
            </div>
            <div className="flex items-center justify-between bg-white dark:bg-gray-800 p-3 rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="bg-gray-100 dark:bg-gray-700 p-2 rounded-full">
                  <span className="text-gray-600 dark:text-gray-400 font-semibold">2</span>
                </div>
                <span className="font-medium">MM 2</span>
              </div>
            </div>
            <div className="flex items-center justify-between bg-white dark:bg-gray-800 p-3 rounded-lg">
              <div className="flex items-center space-x-3">
                <div className="bg-gray-100 dark:bg-gray-700 p-2 rounded-full">
                  <span className="text-gray-600 dark:text-gray-400 font-semibold">3</span>
                </div>
                <span className="font-medium">MM 3</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Transaction Hash */}
        <motion.div
          className="text-sm text-center"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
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
      </motion.div>
    </Modal>
  );
};

export default ConfirmationModal;
