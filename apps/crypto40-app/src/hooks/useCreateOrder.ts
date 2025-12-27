"use client";

import { useState, useCallback } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import {
  getOrderService,
  getOnChainOrderService,
  isInDemoMode,
  type CreateOrderInput,
  type OrderResult,
} from "@/services/orders";

interface UseCreateOrderReturn {
  createOrder: (input: Omit<CreateOrderInput, "userAddress">) => Promise<OrderResult | null>;
  isLoading: boolean;
  isPending: boolean;
  isConfirming: boolean;
  error: Error | null;
  orderResult: OrderResult | null;
  reset: () => void;
}

export const useCreateOrder = (): UseCreateOrderReturn => {
  const { address } = useAccount();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [orderResult, setOrderResult] = useState<OrderResult | null>(null);

  const { writeContract, data: txHash, isPending, error: writeError, reset: resetWrite } = useWriteContract();

  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash: txHash,
  });

  const createOrder = useCallback(
    async (input: Omit<CreateOrderInput, "userAddress">): Promise<OrderResult | null> => {
      if (!address) {
        setError(new Error("Wallet not connected"));
        return null;
      }

      setIsLoading(true);
      setError(null);
      setOrderResult(null);

      const fullInput: CreateOrderInput = {
        ...input,
        userAddress: address,
      };

      try {
        if (isInDemoMode()) {
          const service = getOrderService();
          if (!service.createOrder) {
            throw new Error("createOrder not available on this service");
          }
          const result = await service.createOrder(fullInput);
          setOrderResult(result);
          setIsLoading(false);
          return result;
        } else {
          // On-chain mode
          const onChainService = getOnChainOrderService();
          const params = onChainService.getCreateOrderParams(fullInput);

          writeContract(params, {
            onSuccess: async (hash) => {
              // Wait for transaction to be indexed, then parse the event
              // The actual result will be set after confirmation
              console.log("Transaction submitted:", hash);
            },
            onError: (err) => {
              setError(err);
              setIsLoading(false);
            },
          });

          // Return null for now - the result will be available after confirmation
          // The component should watch isConfirmed and txHash
          return null;
        }
      } catch (err) {
        const error = err instanceof Error ? err : new Error("Failed to create order");
        setError(error);
        setIsLoading(false);
        return null;
      }
    },
    [address, writeContract],
  );

  if (writeError && !error) {
    setError(writeError);
  }

  if (isConfirmed && txHash && !orderResult && !isInDemoMode()) {
    // Note: We'd need the logs to parse the orderId, but for now create a placeholder
    const result: OrderResult = {
      orderId: "",
      transactionHash: txHash,
      status: "OPEN",
      type: "BUY",
      userAddress: address || "",
      tokenSent: "",
      tokenSentAddress: "",
      tokenSentAmount: "0",
      tokenReceived: "",
      tokenReceivedAddress: "",
      tokenReceivedAmount: "0",
      fee: "0",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setOrderResult(result);
    setIsLoading(false);
  }

  const reset = useCallback(() => {
    setIsLoading(false);
    setError(null);
    setOrderResult(null);
    resetWrite();
  }, [resetWrite]);

  return {
    createOrder,
    isLoading: isLoading || isPending || isConfirming,
    isPending,
    isConfirming,
    error,
    orderResult,
    reset,
  };
};
