"use client";

import { useReadContract, useWriteContract, useTransaction } from "wagmi";
import { useAccount } from "wagmi";
import { parseEther, formatEther, formatUnits } from "viem";
import { Crypto40ABI, ERC20_ABI } from "@/lib/abis";
import { useState, useEffect } from "react";
import { TokenMetadata, SupportedTokens } from "@/constants/tokens";

const CONTRACT_ADDRESSES = {
  crypto40: process.env.NEXT_PUBLIC_CRYPTO40_ADDRESS as `0x${string}`,
  usdc: process.env.NEXT_PUBLIC_USDC_ADDRESS as `0x${string}`,
} as const;

// Get chain ID from environment - same as usePriceOracle
const getConfiguredChainId = (): number => {
  const chainIdStr = process.env.NEXT_PUBLIC_CHAIN_ID;
  // Default to Arbitrum Sepolia (421614)
  return chainIdStr ? parseInt(chainIdStr, 10) : 421614;
};

/**
 * Hook to interact with Crypto40 token contract
 */
export const useCrypto40Balance = () => {
  const [mounted, setMounted] = useState(false);
  const { address } = useAccount();
  const configuredChainId = getConfiguredChainId();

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
    chainId: configuredChainId,
    query: {
      enabled: mounted && !!address && !!CONTRACT_ADDRESSES.crypto40,
    },
  });

  const { data: totalSupply } = useReadContract({
    address: CONTRACT_ADDRESSES.crypto40,
    abi: Crypto40ABI,
    functionName: "totalSupply",
    chainId: configuredChainId,
    query: {
      enabled: mounted && !!CONTRACT_ADDRESSES.crypto40,
    },
  });

  const { data: tokenName } = useReadContract({
    address: CONTRACT_ADDRESSES.crypto40,
    abi: Crypto40ABI,
    functionName: "name",
    chainId: configuredChainId,
    query: {
      enabled: mounted && !!CONTRACT_ADDRESSES.crypto40,
    },
  });

  const { data: tokenSymbol } = useReadContract({
    address: CONTRACT_ADDRESSES.crypto40,
    abi: Crypto40ABI,
    functionName: "symbol",
    chainId: configuredChainId,
    query: {
      enabled: mounted && !!CONTRACT_ADDRESSES.crypto40,
    },
  });

  const settlerAddress = process.env.NEXT_PUBLIC_SETTLER_ADDRESS as `0x${string}`;
  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: CONTRACT_ADDRESSES.crypto40,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: mounted && address ? [address, settlerAddress] : undefined,
    chainId: configuredChainId,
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
  const configuredChainId = getConfiguredChainId();

  useEffect(() => {
    setMounted(true);
  }, []);

  const {
    data: balance,
    refetch: refetchBalance,
    isLoading,
    error: balanceError,
  } = useReadContract({
    address: CONTRACT_ADDRESSES.usdc,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: mounted && address ? [address] : undefined,
    chainId: configuredChainId,
    query: {
      enabled: mounted && !!address && !!CONTRACT_ADDRESSES.usdc,
    },
  });

  const settlerAddress = process.env.NEXT_PUBLIC_SETTLER_ADDRESS as `0x${string}`;
  const {
    data: allowance,
    refetch: refetchAllowance,
    error: allowanceError,
  } = useReadContract({
    address: CONTRACT_ADDRESSES.usdc,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: mounted && address ? [address, settlerAddress] : undefined,
    chainId: configuredChainId,
    query: {
      enabled: mounted && !!address && !!CONTRACT_ADDRESSES.usdc && !!settlerAddress,
    },
  });

  // Log errors for debugging
  useEffect(() => {
    if (balanceError) {
      console.error("[useUSDCBalance] Balance fetch error:", balanceError);
    }
  }, [balanceError]);

  useEffect(() => {
    if (allowanceError) {
      console.error("[useUSDCBalance] Allowance fetch error:", allowanceError);
    }
  }, [allowanceError]);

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
