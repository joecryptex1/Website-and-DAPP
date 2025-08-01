import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { SupportedTokens, TokenMetadata } from "../constants/tokens";

export interface TokenBalance {
  balance: bigint;
  allowance: bigint;
}

export const useTokenBalance = (token: SupportedTokens) => {
  const { address } = useAccount();
  const [balance, setBalance] = useState<bigint>(BigInt(0));
  const [allowance, setAllowance] = useState<bigint>(BigInt(0));

  // Temp mock data
  useEffect(() => {
    if (address) {
      // Simulate loading balances
      const timer = setTimeout(() => {
        setBalance(BigInt(Math.floor(Math.random() * 1000000)) * BigInt(10 ** TokenMetadata[token].decimals));
        setAllowance(BigInt(Math.floor(Math.random() * 1000000)) * BigInt(10 ** TokenMetadata[token].decimals));
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [address, token]);

  return {
    data: { balance, allowance },
    isLoading: !address || (balance === BigInt(0) && allowance === BigInt(0)),
  };
};

export const useTokensBalances = () => {
  const { address } = useAccount();
  const [balances, setBalances] = useState<Record<SupportedTokens, TokenBalance>>();

  useEffect(() => {
    if (address) {
      const timer = setTimeout(() => {
        const mockBalances = Object.values(SupportedTokens).reduce(
          (acc, token) => {
            acc[token] = {
              balance: BigInt(Math.floor(Math.random() * 1000000)) * BigInt(10 ** TokenMetadata[token].decimals),
              allowance: BigInt(Math.floor(Math.random() * 1000000)) * BigInt(10 ** TokenMetadata[token].decimals),
            };
            return acc;
          },
          {} as Record<SupportedTokens, TokenBalance>,
        );

        setBalances(mockBalances);
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [address]);

  return {
    data: balances,
    isLoading: !address || !balances,
  };
};
