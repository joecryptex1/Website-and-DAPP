"use client";

import { useMemo, useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { Prisma, Order as PrismaOrder } from "@prisma/client";
import TokenCard from "./TokenCard";
import OrderRow from "./OrderRow";
import PortfolioSummaryCard from "./PortfolioSummaryCard";
import ConfirmationModal from "./forms/ConfirmationModal";
import OrderStatusModal from "./forms/OrderStatusModal";
import { useTokenHoldings } from "../hooks/useTokenHoldings";
import { useUserOrders, UserOrder } from "../hooks/useUserOrders";
import { TokenMetadata, SetTokenMetadata, SupportedTokens, SupportedSetTokens } from "../constants/tokens";

interface DashboardProps {
  onNavigateToIssue: () => void;
}

type OrderFilter = "all" | "issue" | "redeem";

const ITEMS_PER_PAGE = 10;

interface ConfirmationOrder extends Omit<PrismaOrder, "tokenSent" | "tokenReceived"> {
  tokenSent: string;
  tokenReceived: string;
  orderId?: string;
}

const DASHBOARD_TOKENS = [
  {
    type: "setToken" as const,
    key: SupportedSetTokens.crypto40,
    ...SetTokenMetadata[SupportedSetTokens.crypto40],
    address: SetTokenMetadata[SupportedSetTokens.crypto40].token,
  },
  {
    type: "token" as const,
    key: SupportedTokens.usdc,
    ...TokenMetadata[SupportedTokens.usdc],
  },
];

export default function Dashboard({ onNavigateToIssue }: DashboardProps) {
  const { address, isConnected } = useAccount();
  const { holdings, isLoading, error, refreshHoldings } = useTokenHoldings();
  const { orders, isLoading: ordersLoading, error: ordersError, refreshOrders } = useUserOrders();
  const [orderFilter, setOrderFilter] = useState<OrderFilter>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [isConfirmationModalOpen, setIsConfirmationModalOpen] = useState(false);
  const [isOrderStatusModalOpen, setIsOrderStatusModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<ConfirmationOrder | null>(null);

  const tokenHoldings = useMemo(() => {
    return DASHBOARD_TOKENS.map((token) => {
      const holding = holdings.find((h) => h.tokenAddress.toLowerCase() === token.address.toLowerCase());

      return {
        ...token,
        balance: holding?.balance || "0",
      };
    });
  }, [holdings]);

  const hasAnyHoldings = useMemo(() => {
    return tokenHoldings.some((token) => token.balance !== "0");
  }, [tokenHoldings]);

  const filteredOrders = useMemo(() => {
    if (orderFilter === "all") {
      return orders;
    }
    return orders.filter((order) => order.type.toLowerCase() === orderFilter);
  }, [orders, orderFilter]);

  // Pagination calculations
  const totalPages = useMemo(() => {
    return Math.ceil(filteredOrders.length / ITEMS_PER_PAGE);
  }, [filteredOrders.length]);

  const paginatedOrders = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return filteredOrders.slice(startIndex, endIndex);
  }, [filteredOrders, currentPage]);

  const paginationInfo = useMemo(() => {
    const startItem = filteredOrders.length === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1;
    const endItem = Math.min(currentPage * ITEMS_PER_PAGE, filteredOrders.length);
    return { startItem, endItem, totalItems: filteredOrders.length };
  }, [filteredOrders.length, currentPage]);

  // Reset page when filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [orderFilter]);

  const handleFilterChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setOrderFilter(event.target.value as OrderFilter);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handlePrevPage = () => {
    setCurrentPage((prev) => Math.max(prev - 1, 1));
  };

  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(prev + 1, totalPages));
  };

  // Generate page numbers to display
  const getPageNumbers = (): (number | "ellipsis")[] => {
    const pages: (number | "ellipsis")[] = [];

    if (totalPages <= 7) {
      // Show all pages if 7 or less
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Always show first page
      pages.push(1);

      if (currentPage > 3) {
        pages.push("ellipsis");
      }

      // Show pages around current page
      const start = Math.max(2, currentPage - 1);
      const end = Math.min(totalPages - 1, currentPage + 1);

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (currentPage < totalPages - 2) {
        pages.push("ellipsis");
      }

      // Always show last page
      pages.push(totalPages);
    }

    return pages;
  };

  const convertToConfirmationOrder = (order: UserOrder): ConfirmationOrder => {
    return {
      id: order.id,
      orderId: order.orderId,
      type: order.type.toUpperCase() as "ISSUE" | "REDEEM",
      status: order.status.toUpperCase() as "OPEN" | "FILLING" | "FILLED" | "CANCELLED" | "COMPLETED" | "EXPIRED",
      price: new Prisma.Decimal(order.price),
      amount: new Prisma.Decimal(order.amount),
      date: new Date(order.date),
      orderTo: order.orderTo,
      transactionId: order.transactionId,
      marketMaker: order.marketMaker,
      fee: new Prisma.Decimal(order.fee),
      tokenSent: order.tokenSent,
      tokenSentAddress: order.tokenSentAddress,
      tokenSentAmount: new Prisma.Decimal(order.tokenSentAmount),
      tokenReceived: order.tokenReceived,
      tokenReceivedAddress: order.tokenReceivedAddress,
      tokenReceivedAmount: new Prisma.Decimal(order.tokenReceivedAmount),
      createdAt: new Date(order.createdAt),
      updatedAt: new Date(order.updatedAt),
    };
  };

  const handleOrderClick = (order: UserOrder) => {
    const confirmationOrder = convertToConfirmationOrder(order);
    setSelectedOrder(confirmationOrder);

    if (order.status.toLowerCase() === "completed") {
      setIsConfirmationModalOpen(true);
    } else {
      setIsOrderStatusModalOpen(true);
    }
  };

  const handleCloseConfirmationModal = () => {
    setIsConfirmationModalOpen(false);
    setSelectedOrder(null);
  };

  const handleCloseOrderStatusModal = () => {
    setIsOrderStatusModalOpen(false);
    setSelectedOrder(null);
  };

  console.log("Dashboard of: ", address);
  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Portfolio Dashboard</h1>
        </div>
        <button
          onClick={onNavigateToIssue}
          className="bg-purple-deep hover:bg-purple-vibrant text-white px-6 py-3 rounded-lg font-semibold transition-colors duration-200 flex items-center gap-2"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New Order
        </button>
      </div>

      {/* Portfolio Summary Card */}
      {isConnected && <PortfolioSummaryCard />}

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Token Holdings</h2>
          <button
            onClick={refreshHoldings}
            disabled={isLoading}
            className="text-purple-deep hover:text-purple-vibrant text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-red-600 dark:text-red-400 text-sm">Error loading holdings: {error}</p>
          </div>
        )}

        {!isConnected && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-full mx-auto mb-4 flex items-center justify-center">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Connect your wallet</h3>
            <p className="text-gray-600 dark:text-gray-400">Connect your wallet to view your token holdings</p>
          </div>
        )}

        {isConnected && (
          <>
            {/* Holdings */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {isLoading ? (
                // Loading state
                <TokenCard key="load-1" icon="" name="" symbol="" balance="0" decimals={2} isLoading={true} />
              ) : (
                tokenHoldings.map((token) => (
                  <TokenCard
                    key={token.address}
                    icon={token.icon}
                    name={token.name}
                    symbol={token.symbol}
                    balance={token.balance}
                    decimals={token.decimals}
                    isLoading={false}
                  />
                ))
              )}
            </div>

            {/* Empty state for when no holdings */}
            {!isLoading && !hasAnyHoldings && (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-full mx-auto mb-4 flex items-center justify-center">
                  <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"
                    />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No tokens found</h3>
                <p className="text-gray-600 dark:text-gray-400 mb-6">Start by issuing your first Crypto40 tokens</p>
                <button
                  onClick={onNavigateToIssue}
                  className="bg-purple-deep hover:bg-purple-vibrant text-white px-4 py-2 rounded-lg font-medium transition-colors duration-200"
                >
                  Issue Tokens
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Orders History Section */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Recent Orders
            {orderFilter !== "all" && (
              <span className="ml-2 text-sm font-normal text-gray-500 dark:text-gray-400">
                ({orderFilter === "issue" ? "Issue" : "Redeem"} only)
              </span>
            )}
          </h2>
          <div className="flex items-center gap-3">
            <select
              value={orderFilter}
              onChange={handleFilterChange}
              className="bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-1 text-sm text-gray-900 dark:text-white"
            >
              <option value="all">All Orders</option>
              <option value="issue">Issue</option>
              <option value="redeem">Redeem</option>
            </select>
            <button
              onClick={refreshOrders}
              disabled={ordersLoading}
              className="text-purple-deep hover:text-purple-vibrant text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {ordersLoading ? "Loading..." : "Refresh"}
            </button>
          </div>
        </div>

        {/* Error state for orders */}
        {ordersError && (
          <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-red-600 dark:text-red-400 text-sm">Error loading orders: {ordersError}</p>
          </div>
        )}

        {/* Orders Table */}
        {isConnected ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Type</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Amount</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Token</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Status</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700 dark:text-gray-300">Date</th>
                </tr>
              </thead>
              <tbody>
                {ordersLoading ? (
                  // Loading state
                  Array.from({ length: 3 }).map((_, index) => {
                    const loadingOrderPlaceholder: UserOrder = {
                      id: `loading-${index}`,
                      status: "",
                      price: "0",
                      amount: "0",
                      date: "",
                      orderTo: "",
                      transactionId: "",
                      type: "",
                      marketMaker: "",
                      fee: "0",
                      tokenSent: "",
                      tokenSentAddress: "",
                      tokenSentAmount: "0",
                      tokenReceived: "",
                      tokenReceivedAddress: "",
                      tokenReceivedAmount: "0",
                      createdAt: "",
                      updatedAt: "",
                    };
                    return <OrderRow key={`loading-${index}`} order={loadingOrderPlaceholder} isLoading={true} />;
                  })
                ) : paginatedOrders.length > 0 ? (
                  paginatedOrders.map((order) => (
                    <OrderRow key={order.id} order={order} onClick={() => handleOrderClick(order)} />
                  ))
                ) : orderFilter !== "all" ? (
                  // No orders found for the current filter
                  <tr>
                    <td colSpan={5} className="py-12 text-center">
                      <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-full mx-auto mb-4 flex items-center justify-center">
                        <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                          />
                        </svg>
                      </div>
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                        No {orderFilter} orders found
                      </h3>
                      <p className="text-gray-600 dark:text-gray-400 mb-6">
                        You haven't made any {orderFilter} orders yet
                      </p>
                      <button
                        onClick={() => setOrderFilter("all")}
                        className="text-purple-deep hover:text-purple-vibrant text-sm font-medium"
                      >
                        Show all orders
                      </button>
                    </td>
                  </tr>
                ) : (
                  // Empty state - no orders at all
                  <tr>
                    <td colSpan={5} className="py-12 text-center">
                      <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-full mx-auto mb-4 flex items-center justify-center">
                        <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                          />
                        </svg>
                      </div>
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No orders yet</h3>
                      <p className="text-gray-600 dark:text-gray-400 mb-6">Your transaction history will appear here</p>
                      <button
                        onClick={onNavigateToIssue}
                        className="bg-purple-deep hover:bg-purple-vibrant text-white px-4 py-2 rounded-lg font-medium transition-colors duration-200"
                      >
                        Create First Order
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* Pagination */}
            {filteredOrders.length > 0 && totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
                {/* Pagination info */}
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Showing {paginationInfo.startItem}-{paginationInfo.endItem} of {paginationInfo.totalItems} orders
                </p>

                {/* Pagination controls */}
                <nav className="flex items-center gap-1" aria-label="Pagination">
                  {/* Previous button */}
                  <button
                    onClick={handlePrevPage}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent transition-colors"
                    aria-label="Go to previous page"
                    tabIndex={0}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>

                  {/* Page numbers */}
                  {getPageNumbers().map((page, index) =>
                    page === "ellipsis" ? (
                      <span
                        key={`ellipsis-${index}`}
                        className="px-2 py-1 text-gray-500 dark:text-gray-400"
                        aria-hidden="true"
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={page}
                        onClick={() => handlePageChange(page)}
                        className={`min-w-[36px] h-9 px-3 rounded-lg text-sm font-medium transition-colors ${
                          currentPage === page
                            ? "bg-purple-deep text-white"
                            : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                        }`}
                        aria-label={`Go to page ${page}`}
                        aria-current={currentPage === page ? "page" : undefined}
                        tabIndex={0}
                      >
                        {page}
                      </button>
                    ),
                  )}

                  {/* Next button */}
                  <button
                    onClick={handleNextPage}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent transition-colors"
                    aria-label="Go to next page"
                    tabIndex={0}
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </nav>
              </div>
            )}
          </div>
        ) : (
          // Not connected state
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-200 dark:bg-gray-700 rounded-full mx-auto mb-4 flex items-center justify-center">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Connect your wallet</h3>
            <p className="text-gray-600 dark:text-gray-400">Connect your wallet to view your order history</p>
          </div>
        )}
      </div>

      {selectedOrder && (
        <ConfirmationModal
          isOpen={isConfirmationModalOpen}
          onClose={handleCloseConfirmationModal}
          order={selectedOrder}
        />
      )}

      {selectedOrder && (
        <OrderStatusModal isOpen={isOrderStatusModalOpen} onClose={handleCloseOrderStatusModal} order={selectedOrder} />
      )}
    </div>
  );
}
