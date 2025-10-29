"use client";

import { useReadContract, useWriteContract, useTransaction } from "wagmi";
import { useAccount } from "wagmi";
import { parseEther, formatEther, formatUnits } from "viem";
import { Crypto40ABI } from "@/lib/abis";
import { useState, useEffect } from "react";
import { TokenMetadata, SupportedTokens } from "@/constants/tokens";

const CONTRACT_ADDRESSES = {
  crypto40: process.env.NEXT_PUBLIC_CRYPTO40_ADDRESS as `0x${string}`,
  usdc: process.env.NEXT_PUBLIC_USDC_ADDRESS as `0x${string}`,
} as const;

// Standard ERC20 ABI for basic token operations
const ERC20_ABI = [
  {
    inputs: [{ name: "account", type: "address" }],
    name: "balanceOf",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    name: "allowance",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "decimals",
    outputs: [{ name: "", type: "uint8" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "symbol",
    outputs: [{ name: "", type: "string" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [],
    name: "name",
    outputs: [{ name: "", type: "string" }],
    stateMutability: "view",
    type: "function",
  },
] as const;

/**
 * Hook to interact with Crypto40 token contract
 */
export const useCrypto40Balance = () => {
  const [mounted, setMounted] = useState(false);
  const { address } = useAccount();

  useEffect(() => {
    setMounted(true);
  }, []);

  const {
    data: balance,
    refetch: refetchBalance,
    isLoading,
  } = useReadContract({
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

  // Read Crypto40 allowance for Settler contract
  const settlerAddress = process.env.NEXT_PUBLIC_SETTLER_ADDRESS as `0x${string}`;
  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: CONTRACT_ADDRESSES.crypto40,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: mounted && address ? [address, settlerAddress] : undefined,
    query: {
      enabled: mounted && !!address && !!CONTRACT_ADDRESSES.crypto40 && !!settlerAddress,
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
    balance: balance ? formatEther(balance) : "0",
    balanceRaw: balance,
    allowance: formatBalance(allowance),
    allowanceRaw: allowance,
    totalSupply: formatBalance(totalSupply),
    tokenName,
    tokenSymbol,
    isLoading,

    transferTokens,
    isTransferLoading,
    isTransferSuccess,

    refetchBalance,
    refetchAllowance,

    contractAddress: CONTRACT_ADDRESSES.crypto40,
  };
};

/**
 * Hook to interact with USDC token contract
 */
export const useUSDCBalance = () => {
  const [mounted, setMounted] = useState(false);
  const { address } = useAccount();
  const usdcDecimals = TokenMetadata[SupportedTokens.usdc].decimals;

  useEffect(() => {
    setMounted(true);
  }, []);

  // Read USDC balance
  const {
    data: balance,
    refetch: refetchBalance,
    isLoading,
  } = useReadContract({
    address: CONTRACT_ADDRESSES.usdc,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: mounted && address ? [address] : undefined,
    query: {
      enabled: mounted && !!address && !!CONTRACT_ADDRESSES.usdc,
    },
  });

  // Read USDC allowance for Settler contract
  const settlerAddress = process.env.NEXT_PUBLIC_SETTLER_ADDRESS as `0x${string}`;
  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: CONTRACT_ADDRESSES.usdc,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: mounted && address ? [address, settlerAddress] : undefined,
    query: {
      enabled: mounted && !!address && !!CONTRACT_ADDRESSES.usdc && !!settlerAddress,
    },
  });

  const formatBalance = (balance: bigint | undefined) => {
    if (!balance) return "0";
    return formatUnits(balance, usdcDecimals);
  };

  return {
    balance: formatBalance(balance),
    balanceRaw: balance,
    allowance: formatBalance(allowance),
    allowanceRaw: allowance,
    isLoading,

    refetchBalance,
    refetchAllowance,

    contractAddress: CONTRACT_ADDRESSES.usdc,
  };
};

/**
 * Hook to get all token balances (Crypto40 + USDC)
 */
export const useOnChainBalances = () => {
  const crypto40 = useCrypto40Balance();
  const usdc = useUSDCBalance();

  return {
    crypto40,
    usdc,
    isLoading: crypto40.isLoading || usdc.isLoading,
    refetchAll: () => {
      crypto40.refetchBalance();
      crypto40.refetchAllowance();
      usdc.refetchBalance();
      usdc.refetchAllowance();
    },
  };
};
