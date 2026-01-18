"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useChainId } from "wagmi";
import { SettlerABI } from "@/lib/abis";
import { getOrderService, isInDemoMode, type CreateOrderInput, type OrderResult } from "@/services/orders";
import { prepareContractWrite } from "@/utils/prepareContractWrite";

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
  const { address, chainId: connectedChainId } = useAccount();
  const configChainId = useChainId();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [orderResult, setOrderResult] = useState<OrderResult | null>(null);
  const pendingInputRef = useRef<CreateOrderInput | null>(null);

  const chainId = connectedChainId ?? configChainId;

  const { writeContract, data: txHash, isPending, error: writeError, reset: resetWrite } = useWriteContract();

  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash: txHash,
  });

  // Sync writeError to local error state via useEffect (not during render)
  useEffect(() => {
    if (writeError && !error) {
      setError(writeError);
      setIsLoading(false);
    }
  }, [writeError, error]);

  const createOrder = useCallback(
    async (input: Omit<CreateOrderInput, "userAddress">): Promise<OrderResult | null> => {
      if (!address) {
        setError(new Error("Wallet not connected"));
        return null;
      }

      // Reset any previous writeContract state before starting a new transaction
      // This prevents stale state from interfering with the new transaction
      resetWrite();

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
          pendingInputRef.current = fullInput;

          const settlerAddress = process.env.NEXT_PUBLIC_SETTLER_ADDRESS as `0x${string}`;
          if (!settlerAddress) {
            throw new Error("NEXT_PUBLIC_SETTLER_ADDRESS not set");
          }

          const amount = BigInt(fullInput.amount);
          const orderType = BigInt(fullInput.orderType === "BUY" ? 0 : 1);
          const maxSlippage = BigInt(Math.round(fullInput.maxSlippage * 100));

          const prepared = await prepareContractWrite({
            chainId,
            account: address,
            address: settlerAddress,
            abi: SettlerABI,
            functionName: "createOrder",
            args: [amount, orderType, maxSlippage],
          });

          console.log("[useCreateOrder] createOrder transaction params:", {
            ...prepared.debug,
            settlerAddress,
            amount: amount.toString(),
            orderType: orderType.toString(),
            maxSlippage: maxSlippage.toString(),
          });

          writeContract(
            {
              ...prepared.request,
              type: prepared.type,
              gas: prepared.gas,
              maxFeePerGas: prepared.maxFeePerGas,
              maxPriorityFeePerGas: prepared.maxPriorityFeePerGas,
            },
            {
              onSuccess: (hash) => {
                console.log("Transaction submitted:", hash);
              },
              onError: (err) => {
                setError(err);
                setIsLoading(false);
                pendingInputRef.current = null;
              },
            },
          );

          return null;
        }
      } catch (err) {
        const error = err instanceof Error ? err : new Error("Failed to create order");
        setError(error);
        setIsLoading(false);
        return null;
      }
    },
    [address, chainId, writeContract, resetWrite],
  );

  // Handle successful transaction confirmation
  useEffect(() => {
    if (isConfirmed && txHash && !orderResult && !isInDemoMode()) {
      const pendingInput = pendingInputRef.current;
      const result: OrderResult = {
        orderId: "",
        transactionHash: txHash,
        status: "OPEN",
        type: pendingInput?.orderType || "BUY",
        userAddress: address || "",
        tokenSent: pendingInput?.tokenSent || "",
        tokenSentAddress: pendingInput?.tokenSentAddress || "",
        tokenSentAmount: pendingInput?.tokenSentAmount || "0",
        tokenReceived: pendingInput?.tokenReceived || "",
        tokenReceivedAddress: pendingInput?.tokenReceivedAddress || "",
        tokenReceivedAmount: pendingInput?.tokenReceivedAmount || "0",
        fee: pendingInput?.fee || "0",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setOrderResult(result);
      setIsLoading(false);
      pendingInputRef.current = null;
    }
  }, [isConfirmed, txHash, orderResult, address]);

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
