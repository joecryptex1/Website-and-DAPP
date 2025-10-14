"use client";

import Image from "next/image";
import { UserOrder } from "../hooks/useUserOrders";
import { SmartFormatter } from "../utils/bigint";
import { TokenMetadata, SetTokenMetadata, SupportedTokens, SupportedSetTokens } from "../constants/tokens";

interface OrderRowProps {
  order: UserOrder;
  isLoading?: boolean;
  onClick?: () => void;
}

const getTokenMetadata = (tokenSymbol: string) => {
  if (tokenSymbol.toLowerCase() === SupportedTokens.usdc) {
    return TokenMetadata[SupportedTokens.usdc];
  }
  if (tokenSymbol.toLowerCase() === SupportedSetTokens.crypto40) {
    return SetTokenMetadata[SupportedSetTokens.crypto40];
  }

  // Fallback
  return {
    symbol: tokenSymbol.toUpperCase(),
    name: tokenSymbol,
    decimals: 18,
    icon: "/icons/default.png",
  };
};

const getStatusColor = (status: string) => {
  switch (status.toLowerCase()) {
    case "completed":
      return "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400";
    case "open":
      return "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400";
    case "filling":
    case "filled":
      return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400";
    case "cancelled":
    case "expired":
      return "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400";
    default:
      return "bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400";
  }
};

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export default function OrderRow({ order, isLoading = false, onClick }: OrderRowProps) {
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  if (isLoading) {
    return (
      <tr className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700">
        <td className="py-4 px-4">
          <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-16 animate-pulse"></div>
        </td>
        <td className="py-4 px-4">
          <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-20 animate-pulse"></div>
        </td>
        <td className="py-4 px-4">
          <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-24 animate-pulse"></div>
        </td>
        <td className="py-4 px-4">
          <div className="h-6 bg-gray-300 dark:bg-gray-600 rounded w-16 animate-pulse"></div>
        </td>
        <td className="py-4 px-4">
          <div className="h-4 bg-gray-300 dark:bg-gray-600 rounded w-20 animate-pulse"></div>
        </td>
      </tr>
    );
  }

  const tokenMetadata = getTokenMetadata(order.tokenReceived);
  const formattedAmount = isDemoMode
    ? parseFloat(order.tokenReceivedAmount).toLocaleString(undefined, {
        style: "decimal",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }) || "0"
    : (() => {
        try {
          const amountBigInt = BigInt(order.tokenReceivedAmount || "0");
          return SmartFormatter.formatForDisplay(amountBigInt, tokenMetadata.decimals, false);
        } catch (error) {
          console.error("Error converting to BigInt:", error);
          return order.tokenReceivedAmount || "0";
        }
      })();

  const isClickable = order.status.toLowerCase() === "completed" && onClick;

  const handleClick = () => {
    if (isClickable && onClick) {
      onClick();
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (isClickable && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      handleClick();
    }
  };

  return (
    <tr
      className={`border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors ${
        isClickable ? "cursor-pointer" : ""
      }`}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      tabIndex={isClickable ? 0 : undefined}
      role={isClickable ? "button" : undefined}
      aria-label={isClickable ? `View details for ${order.type} order` : undefined}
    >
      <td className="py-4 px-4">
        <span className="font-medium text-gray-900 dark:text-white capitalize">{order.type.toLowerCase()}</span>
      </td>

      <td className="py-4 px-4">
        <span className="text-gray-900 dark:text-white">{formattedAmount}</span>
      </td>

      <td className="py-4 px-4">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 relative">
            <Image
              src={tokenMetadata.icon}
              alt={`${tokenMetadata.symbol} icon`}
              fill
              className="rounded-full object-cover"
              sizes="24px"
            />
          </div>
          <span className="text-gray-900 dark:text-white font-medium">{tokenMetadata.symbol}</span>
        </div>
      </td>

      <td className="py-4 px-4">
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
          {order.status}
        </span>
      </td>

      <td className="py-4 px-4">
        <span className="text-gray-600 dark:text-gray-400">{formatDate(order.date)}</span>
      </td>
    </tr>
  );
}
