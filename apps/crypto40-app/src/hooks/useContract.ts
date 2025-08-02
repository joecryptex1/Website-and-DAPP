"use client";

import { useReadContract, useWriteContract, useTransaction } from "wagmi";
import { useAccount } from "wagmi";
import { parseEther, formatEther } from "viem";
import { Crypto40ABI, SettlerABI } from "@/lib/abis";
import { useState, useEffect } from "react";

const CONTRACT_ADDRESSES = {
  crypto40: process.env.NEXT_PUBLIC_CRYPTO40_ADDRESS as `0x${string}`,
  settler: process.env.NEXT_PUBLIC_SETTLER_ADDRESS as `0x${string}`,
} as const;

const CHAIN_CONFIG = {
  name: process.env.NEXT_PUBLIC_CHAIN_NAME || "arbitrum-sepolia",
  id: parseInt(process.env.NEXT_PUBLIC_CHAIN_ID || "421614"),
} as const;

console.log("SettlerABI available:", !!SettlerABI);
console.log("CHAIN_CONFIG:", CHAIN_CONFIG);

export const useCrypto40Contract = () => {
  const [mounted, setMounted] = useState(false);
  const { address } = useAccount();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Read contract data
  const { data: balance, refetch: refetchBalance } = useReadContract({
    address: CONTRACT_ADDRESSES.crypto40,
    abi: Crypto40ABI,
    functionName: "balanceOf",
    args: mounted && address ? [address] : undefined,
    query: {
      enabled: mounted && !!address && !!CONTRACT_ADDRESSES.crypto40,
    },
  });

  const { data: totalSupply } = useReadContract({
    address: CONTRACT_ADDRESSES.crypto40,
    abi: Crypto40ABI,
    functionName: "totalSupply",
    query: {
      enabled: mounted && !!CONTRACT_ADDRESSES.crypto40,
    },
  });

  const { data: tokenName } = useReadContract({
    address: CONTRACT_ADDRESSES.crypto40,
    abi: Crypto40ABI,
    functionName: "name",
    query: {
      enabled: mounted && !!CONTRACT_ADDRESSES.crypto40,
    },
  });

  const { data: tokenSymbol } = useReadContract({
    address: CONTRACT_ADDRESSES.crypto40,
    abi: Crypto40ABI,
    functionName: "symbol",
    query: {
      enabled: mounted && !!CONTRACT_ADDRESSES.crypto40,
    },
  });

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

  const formatBalance = (balance: bigint | undefined) => {
    if (!balance) return "0";
    return formatEther(balance);
  };

  return {
    balance: formatBalance(balance),
    totalSupply: formatBalance(totalSupply),
    tokenName,
    tokenSymbol,

    transferTokens,
    isTransferLoading,
    isTransferSuccess,

    refetchBalance,
    formatBalance,

    contractAddress: CONTRACT_ADDRESSES.crypto40,
  };
};
