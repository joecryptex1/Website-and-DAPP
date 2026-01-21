"use client";

import { useWriteContract, useTransaction } from "wagmi";
//import { useAccount } from "wagmi";
import { parseEther } from "viem";
import { Crypto40ABI } from "@/lib/abis";
import { useMulticallData } from "./useMulticallData";

const CONTRACT_ADDRESSES = {
  crypto40: process.env.NEXT_PUBLIC_CRYPTO40_ADDRESS as `0x${string}`,
  usdc: process.env.NEXT_PUBLIC_USDC_ADDRESS as `0x${string}`,
} as const;

export const useCrypto40Balance = () => {
  //TODO: Verify if we need this
  //const { address } = useAccount();
  const { crypto40, isLoading, refetch } = useMulticallData();

  const { writeContract, data: transferData, isPending: isTransferLoading } = useWriteContract();

  const { isSuccess: isTransferSuccess } = useTransaction({
    hash: transferData,
  });

  const transferTokens = (to: string, amount: string) => {
    if (!CONTRACT_ADDRESSES.crypto40) return;
    writeContract({
      address: CONTRACT_ADDRESSES.crypto40,
      abi: Crypto40ABI,
      functionName: "transfer",
      args: [to as `0x${string}`, parseEther(amount)],
    });
  };

  return {
    balance: crypto40.balance,
    balanceRaw: crypto40.balanceRaw,
    allowance: crypto40.allowance,
    allowanceRaw: crypto40.allowanceRaw,
    totalSupply: crypto40.totalSupply,
    tokenName: crypto40.name,
    tokenSymbol: crypto40.symbol,
    isLoading,

    // Write operations
    transferTokens,
    isTransferLoading,
    isTransferSuccess,

    refetchBalance: refetch,
    refetchAllowance: refetch,

    contractAddress: CONTRACT_ADDRESSES.crypto40,
  };
};

export const useUSDCBalance = () => {
  const { usdc, isLoading, refetch } = useMulticallData();

  return {
    balance: usdc.balance,
    balanceRaw: usdc.balanceRaw,
    allowance: usdc.allowance,
    allowanceRaw: usdc.allowanceRaw,
    isLoading,

    refetchBalance: refetch,
    refetchAllowance: refetch,

    contractAddress: CONTRACT_ADDRESSES.usdc,
  };
};

/**
 * Hook to get all token balances (Crypto40 + USDC)
 */
export const useOnChainBalances = () => {
  const { crypto40, usdc, isLoading, refetch } = useMulticallData();

  return {
    crypto40: {
      balance: crypto40.balance,
      balanceRaw: crypto40.balanceRaw,
      allowance: crypto40.allowance,
      allowanceRaw: crypto40.allowanceRaw,
      totalSupply: crypto40.totalSupply,
      tokenName: crypto40.name,
      tokenSymbol: crypto40.symbol,
      isLoading,
      refetchBalance: refetch,
      refetchAllowance: refetch,
      contractAddress: CONTRACT_ADDRESSES.crypto40,
    },
    usdc: {
      balance: usdc.balance,
      balanceRaw: usdc.balanceRaw,
      allowance: usdc.allowance,
      allowanceRaw: usdc.allowanceRaw,
      isLoading,
      refetchBalance: refetch,
      refetchAllowance: refetch,
      contractAddress: CONTRACT_ADDRESSES.usdc,
    },
    isLoading,
    refetchAll: refetch,
  };
};
