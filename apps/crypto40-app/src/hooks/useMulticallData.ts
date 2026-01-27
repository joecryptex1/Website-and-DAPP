"use client";

import { useCallback, useMemo } from "react";
import { useAccount, useReadContracts } from "wagmi";
import { formatUnits, formatEther, type Address, zeroAddress } from "viem";
import { Crypto40ABI, ERC20_ABI, MockPriceOracleABI } from "@/lib/abis";
import { TokenMetadata, SupportedTokens } from "@/constants/tokens";

const CONTRACT_ADDRESSES = {
  crypto40: process.env.NEXT_PUBLIC_CRYPTO40_ADDRESS as Address,
  usdc: process.env.NEXT_PUBLIC_USDC_ADDRESS as Address,
  settler: process.env.NEXT_PUBLIC_SETTLER_ADDRESS as Address,
  priceOracle: process.env.NEXT_PUBLIC_CRYPTO40_PRICE_ORACLE_ADDRESS as Address,
} as const;

const getConfiguredChainId = (): number => {
  const chainIdStr = process.env.NEXT_PUBLIC_CHAIN_ID;
  return chainIdStr ? parseInt(chainIdStr, 10) : 421614;
};

export interface MulticallData {
  crypto40: {
    balance: string;
    balanceRaw: bigint;
    allowance: string;
    allowanceRaw: bigint;
    totalSupply: string;
    totalSupplyRaw: bigint;
    name: string;
    symbol: string;
  };

  usdc: {
    balance: string;
    balanceRaw: bigint;
    allowance: string;
    allowanceRaw: bigint;
  };

  oracle: {
    price: number;
    rawPrice: bigint;
    decimals: number;
    formattedPrice: number;
  };
}

const extractBigInt = (result: unknown): bigint => {
  if (result === undefined || result === null) return BigInt(0);
  if (typeof result === "bigint") return result;
  if (typeof result === "number") return BigInt(result);
  if (typeof result === "string") {
    try {
      return BigInt(result);
    } catch {
      return BigInt(0);
    }
  }
  return BigInt(0);
};

const extractString = (result: unknown, fallback: string): string => {
  if (typeof result === "string") return result;
  return fallback;
};

const extractNumber = (result: unknown, fallback: number): number => {
  if (typeof result === "number") return result;
  if (typeof result === "bigint") return Number(result);
  return fallback;
};

export const useMulticallData = () => {
  const { address: userAddress } = useAccount();
  const chainId = getConfiguredChainId();
  const usdcDecimals = TokenMetadata[SupportedTokens.usdc].decimals;

  const effectiveUserAddress = userAddress || zeroAddress;
  const effectiveSettlerAddress = CONTRACT_ADDRESSES.settler || zeroAddress;

  const contracts = useMemo(
    () =>
      [
        {
          address: CONTRACT_ADDRESSES.crypto40,
          abi: Crypto40ABI,
          functionName: "totalSupply",
          chainId,
        },
        {
          address: CONTRACT_ADDRESSES.crypto40,
          abi: Crypto40ABI,
          functionName: "name",
          chainId,
        },
        {
          address: CONTRACT_ADDRESSES.crypto40,
          abi: Crypto40ABI,
          functionName: "symbol",
          chainId,
        },
        {
          address: CONTRACT_ADDRESSES.priceOracle,
          abi: MockPriceOracleABI,
          functionName: "getLatestRoundData",
          chainId,
        },
        {
          address: CONTRACT_ADDRESSES.priceOracle,
          abi: MockPriceOracleABI,
          functionName: "decimals",
          chainId,
        },
        {
          address: CONTRACT_ADDRESSES.crypto40,
          abi: Crypto40ABI,
          functionName: "balanceOf",
          args: [effectiveUserAddress],
          chainId,
        },
        {
          address: CONTRACT_ADDRESSES.crypto40,
          abi: ERC20_ABI,
          functionName: "allowance",
          args: [effectiveUserAddress, effectiveSettlerAddress],
          chainId,
        },
        {
          address: CONTRACT_ADDRESSES.usdc,
          abi: ERC20_ABI,
          functionName: "balanceOf",
          args: [effectiveUserAddress],
          chainId,
        },
        {
          address: CONTRACT_ADDRESSES.usdc,
          abi: ERC20_ABI,
          functionName: "allowance",
          args: [effectiveUserAddress, effectiveSettlerAddress],
          chainId,
        },
      ] as const,
    [chainId, effectiveUserAddress, effectiveSettlerAddress],
  );

  const {
    data: results,
    isLoading,
    isError,
    error,
    refetch,
  } = useReadContracts({
    contracts,
    query: {
      enabled: !!CONTRACT_ADDRESSES.crypto40 && !!CONTRACT_ADDRESSES.usdc && !!CONTRACT_ADDRESSES.priceOracle,
      //TODO: Verify this is ok or if we need to use the env var for the refetch interval
      refetchInterval: 30_000,
      placeholderData: (previousData) => previousData,
    },
  });

  const data = useMemo((): MulticallData | null => {
    if (!results) return null;

    const getResult = (index: number) => {
      const item = results[index];
      if (!item || item.status !== "success") return undefined;
      return item.result;
    };

    const oracleRawPrice = extractBigInt(getResult(3));
    const oracleDecimals = extractNumber(getResult(4), 8);
    const oracleFormattedPrice = Number(oracleRawPrice) / Math.pow(10, oracleDecimals);

    const crypto40BalanceRaw = userAddress ? extractBigInt(getResult(5)) : BigInt(0);
    const crypto40AllowanceRaw = userAddress ? extractBigInt(getResult(6)) : BigInt(0);
    const crypto40TotalSupplyRaw = extractBigInt(getResult(0));

    const usdcBalanceRaw = userAddress ? extractBigInt(getResult(7)) : BigInt(0);
    const usdcAllowanceRaw = userAddress ? extractBigInt(getResult(8)) : BigInt(0);

    return {
      crypto40: {
        balance: formatEther(crypto40BalanceRaw),
        balanceRaw: crypto40BalanceRaw,
        allowance: formatEther(crypto40AllowanceRaw),
        allowanceRaw: crypto40AllowanceRaw,
        totalSupply: formatEther(crypto40TotalSupplyRaw),
        totalSupplyRaw: crypto40TotalSupplyRaw,
        name: extractString(getResult(1), "Cryptex40"),
        symbol: extractString(getResult(2), "CRYPTEX40"),
      },
      usdc: {
        balance: formatUnits(usdcBalanceRaw, usdcDecimals),
        balanceRaw: usdcBalanceRaw,
        allowance: formatUnits(usdcAllowanceRaw, usdcDecimals),
        allowanceRaw: usdcAllowanceRaw,
      },
      oracle: {
        price: oracleFormattedPrice,
        rawPrice: oracleRawPrice,
        decimals: oracleDecimals,
        formattedPrice: oracleFormattedPrice,
      },
    };
  }, [results, usdcDecimals, userAddress]);

  const refetchAll = useCallback(() => {
    return refetch();
  }, [refetch]);

  return {
    data,
    isLoading,
    isError,
    error,
    refetch: refetchAll,

    crypto40: data?.crypto40 ?? {
      balance: "0",
      balanceRaw: BigInt(0),
      allowance: "0",
      allowanceRaw: BigInt(0),
      totalSupply: "0",
      totalSupplyRaw: BigInt(0),
      name: "Cryptex40",
      symbol: "CRYPTEX40",
    },
    usdc: data?.usdc ?? {
      balance: "0",
      balanceRaw: BigInt(0),
      allowance: "0",
      allowanceRaw: BigInt(0),
    },
    oracle: data?.oracle ?? {
      price: 0,
      rawPrice: BigInt(0),
      decimals: 8,
      formattedPrice: 0,
    },
  };
};

/**
 * Smaller hook for just token balances
 * Use when we only need balance/allowance data without oracle price
 */
export const useMulticallBalances = () => {
  const { data, isLoading, refetch, crypto40, usdc } = useMulticallData();

  return {
    data: data
      ? {
          [SupportedTokens.usdc]: {
            balance: usdc.balanceRaw,
            allowance: usdc.allowanceRaw,
          },
          crypto40: {
            balance: crypto40.balanceRaw,
            allowance: crypto40.allowanceRaw,
          },
        }
      : null,
    isLoading,
    refetch,
    crypto40,
    usdc,
  };
};

/**
 * Use when we only need the price without balance data
 */
export const useMulticallPrice = () => {
  const { isLoading, refetch, oracle, isError, error } = useMulticallData();

  return {
    price: oracle.formattedPrice,
    rawPrice: oracle.rawPrice,
    decimals: oracle.decimals,
    isLoading,
    isError,
    error,
    retry: refetch,
    isStale: false,
  };
};
