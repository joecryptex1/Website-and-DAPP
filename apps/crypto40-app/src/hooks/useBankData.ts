import { useQuery } from "@tanstack/react-query";
import { useAccount } from "wagmi";
import { SupportedTokens, TokenMetadata } from "../constants/tokens";

interface BankBalance {
  balance: bigint;
  allowance: bigint;
}

interface BankBalances {
  [key: string]: BankBalance;
}

interface ApiBalanceResponse {
  tokenAddress: string;
  balance: string;
  allowance?: string;
}

export const useBankData = () => {
  const { address } = useAccount();

  return useQuery({
    queryKey: ["bankBalances", address],
    queryFn: async () => {
      if (!address) return null;

      const response = await fetch(`/api/bank?address=${address}`);
      if (!response.ok) {
        throw new Error("Failed to fetch bank data");
      }

      const data = await response.json();

      const balances: BankBalances = {};

      Object.values(SupportedTokens).forEach((token) => {
        balances[token] = {
          balance: BigInt(0),
          allowance: BigInt(0),
        };
      });

      data.balances.forEach((balance: ApiBalanceResponse) => {
        const token = Object.values(SupportedTokens).find(
          (t) => TokenMetadata[t].address.toLowerCase() === balance.tokenAddress.toLowerCase(),
        );

        if (token) {
          balances[token] = {
            balance: BigInt(balance.balance),
            allowance: BigInt(balance.allowance || 0),
          };
        }
      });

      return balances;
    },
    enabled: !!address,
  });
};
