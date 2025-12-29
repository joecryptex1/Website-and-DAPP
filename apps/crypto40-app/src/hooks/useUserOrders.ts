"use client";

import { useState, useEffect, useCallback } from "react";
import { useAccount } from "wagmi";
import { fetchOrders } from "../utils/orderDataSource";

export interface UserOrder {
  id: string;
  orderId?: string;
  status: string;
  price: string;
  amount: string;
  date: string;
  orderTo: string;
  transactionId: string;
  type: string;
  marketMaker: string;
  fee: string;
  tokenSent: string;
  tokenSentAddress: string;
  tokenSentAmount: string;
  tokenReceived: string;
  tokenReceivedAddress: string;
  tokenReceivedAmount: string;
  createdAt: string;
  updatedAt: string;
}

export const useUserOrders = () => {
  const { address } = useAccount();
  const [orders, setOrders] = useState<UserOrder[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchUserOrders = useCallback(async () => {
    if (!address) {
      setOrders([]);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const userOrders = await fetchOrders(address);
      setOrders(userOrders);
    } catch (err) {
      console.error("Error fetching user orders:", err);
      setError(err instanceof Error ? err.message : "Failed to fetch orders");
      setOrders([]);
    } finally {
      setIsLoading(false);
    }
  }, [address]);

  const refreshOrders = useCallback(() => {
    fetchUserOrders();
  }, [fetchUserOrders]);

  useEffect(() => {
    fetchUserOrders();
  }, [fetchUserOrders]);

  return {
    orders,
    isLoading,
    error,
    refreshOrders,
  };
};
