import { useAccount, useReadContract } from "wagmi";
import { erc20Abi } from "viem";
import { SupportedTokens, TokenMetadata } from "../constants/tokens";

export interface TokenBalance {
  balance: bigint;
  allowance: bigint;
}

export const useTokenBalance = (token: SupportedTokens) => {
  const { address } = useAccount();
  const tokenAddress = TokenMetadata[token].address;

  const { data: balance = BigInt(0), isLoading: isBalanceLoading } = useReadContract({
    address: tokenAddress as `0x${string}`,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: [address as `0x${string}`],
    account: address,
  });

  const { data: allowance = BigInt(0), isLoading: isAllowanceLoading } = useReadContract({
    address: tokenAddress as `0x${string}`,
    abi: erc20Abi,
    functionName: "allowance",
    args: [address as `0x${string}`, process.env.NEXT_PUBLIC_CRYPTO40_ADDRESS as `0x${string}`],
    account: address,
  });

  return {
    data: { balance: balance as bigint, allowance: allowance as bigint },
    isLoading: !address || isBalanceLoading || isAllowanceLoading,
  };
};

export const useTokensBalances = () => {
  const results = Object.values(SupportedTokens).map((token) => {
    const { data, isLoading } = useTokenBalance(token);
    return { token, data, isLoading };
  });

  const isLoading = results.some((result) => result.isLoading);
  const balances = results.reduce(
    (acc, { token, data }) => {
      acc[token] = data;
      return acc;
    },
    {} as Record<SupportedTokens, TokenBalance>,
  );

  return {
    data: balances,
    isLoading,
  };
};
