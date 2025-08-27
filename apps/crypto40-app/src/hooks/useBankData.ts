import { useQuery } from "@tanstack/react-query";
import { useAccount } from "wagmi";
import { SupportedTokens, TokenMetadata, SupportedSetTokens, SetTokenMetadata } from "../constants/tokens";
import { DemoMath } from "../utils/bigint";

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

      // Initialize balances for all supported tokens and set tokens
      Object.values(SupportedTokens).forEach((token) => {
        balances[token] = {
          balance: BigInt(0),
          allowance: BigInt(0),
        };
      });

      Object.values(SupportedSetTokens).forEach((setToken) => {
        balances[setToken] = {
          balance: BigInt(0),
          allowance: BigInt(0),
        };
      });

      data.balances.forEach((balance: ApiBalanceResponse) => {
        const token = Object.values(SupportedTokens).find((t) => {
          const expected = TokenMetadata[t].address.toLowerCase();
          const actual = balance.tokenAddress.toLowerCase();
          return expected === actual;
        });

        // Check if it's a set token
        const setToken = Object.values(SupportedSetTokens).find((st) => {
          const expected = SetTokenMetadata[st].token.toLowerCase();
          const actual = balance.tokenAddress.toLowerCase();
          return expected === actual;
        });

        const foundKey = token || setToken;

        if (foundKey) {
          const parsedBalance = DemoMath.fromFloatString(balance.balance);
          const parsedAllowance = DemoMath.fromFloatString(balance.allowance || "0");

          balances[foundKey] = {
            balance: parsedBalance,
            allowance: parsedAllowance,
          };
        }
      });

      console.log("Final balances object:", balances);

      return balances;
    },
    enabled: !!address,
  });
};
