"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { getOrderService, type OrderStatus, type OrderResult } from "@/services/orders";

interface UseOrderStatusReturn {
  status: OrderStatus | null;
  order: OrderResult | null;
  isPolling: boolean;
  error: Error | null;
  startPolling: () => void;
  stopPolling: () => void;
  refresh: () => Promise<void>;
}

export const useOrderStatus = (orderId: string | null, autoStart = true): UseOrderStatusReturn => {
  const [status, setStatus] = useState<OrderStatus | null>(null);
  const [order, setOrder] = useState<OrderResult | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const cleanupRef = useRef<(() => void) | null>(null);
  const orderService = getOrderService();

  const handleStatusUpdate = useCallback((newStatus: OrderStatus, updatedOrder?: OrderResult) => {
    setStatus(newStatus);
    if (updatedOrder) {
      setOrder(updatedOrder);
    }

    // Stop polling on terminal states
    if (newStatus === "COMPLETED" || newStatus === "CANCELLED" || newStatus === "EXPIRED") {
      setIsPolling(false);
    }
  }, []);

  const startPolling = useCallback(() => {
    if (!orderId || isPolling) return;

    setIsPolling(true);
    setError(null);

    try {
      const cleanup = orderService.pollOrderStatus(orderId, handleStatusUpdate);
      cleanupRef.current = cleanup;
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to start polling"));
      setIsPolling(false);
    }
  }, [orderId, isPolling, orderService, handleStatusUpdate]);

  const stopPolling = useCallback(() => {
    if (cleanupRef.current) {
      cleanupRef.current();
      cleanupRef.current = null;
    }
    setIsPolling(false);
  }, []);

  const refresh = useCallback(async () => {
    if (!orderId) return;

    try {
      setError(null);
      const fetchedOrder = await orderService.getOrder(orderId);
      if (fetchedOrder) {
        setOrder(fetchedOrder);
        setStatus(fetchedOrder.status);
      }
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch order"));
    }
  }, [orderId, orderService]);

  // Auto-start polling when orderId changes
  useEffect(() => {
    if (orderId && autoStart) {
      refresh().then(() => {
        if (status !== "COMPLETED" && status !== "CANCELLED" && status !== "EXPIRED") {
          startPolling();
        }
      });
    }

    return () => {
      stopPolling();
    };
  }, [orderId, autoStart]);

  useEffect(() => {
    return () => {
      if (cleanupRef.current) {
        cleanupRef.current();
      }
    };
  }, []);

  return {
    status,
    order,
    isPolling,
    error,
    startPolling,
    stopPolling,
    refresh,
  };
};
