"use client";

import { useState, useEffect } from "react";
import { useAccount } from "wagmi";

export interface UserOrder {
  id: string;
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

  const fetchUserOrders = async () => {
    if (!address) {
      setOrders([]);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Fetch all orders and filter client-side for now
      // TODO: Add orderTo query parameter to the API for server-side filtering
      const response = await fetch("/api/orders");

      if (!response.ok) {
        throw new Error(`Failed to fetch orders: ${response.statusText}`);
      }

      const allOrders: UserOrder[] = await response.json();

      // Filter orders for the current user
      const userOrders = allOrders.filter((order) => order.orderTo.toLowerCase() === address.toLowerCase());

      setOrders(userOrders);
    } catch (err) {
      console.error("Error fetching user orders:", err);
      setError(err instanceof Error ? err.message : "Failed to fetch orders");
      setOrders([]);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshOrders = () => {
    fetchUserOrders();
  };

  useEffect(() => {
    fetchUserOrders();
  }, [address]);

  return {
    orders,
    isLoading,
    error,
    refreshOrders,
  };
};
