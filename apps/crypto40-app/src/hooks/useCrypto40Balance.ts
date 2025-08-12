import { useAccount, useReadContract } from "wagmi";
import { Crypto40ABI } from "../lib/abis/crypto40";
import { SetTokenMetadata, SupportedSetTokens } from "../constants/tokens";

export interface Crypto40Balance {
  balance: bigint;
  allowance: bigint;
}

export const useCrypto40Balance = () => {
  const { address } = useAccount();
  const crypto40Address = SetTokenMetadata[SupportedSetTokens.crypto40].token as `0x${string}`;
  const settlerAddress = process.env.NEXT_PUBLIC_SETTLER_ADDRESS as `0x${string}`;

  const { data: balance = BigInt(0), isLoading: isBalanceLoading } = useReadContract({
    address: crypto40Address,
    abi: Crypto40ABI,
    functionName: "balanceOf",
    args: [address as `0x${string}`],
    query: {
      enabled: !!address && !!crypto40Address,
    },
  });

  const { data: allowance = BigInt(0), isLoading: isAllowanceLoading } = useReadContract({
    address: crypto40Address,
    abi: Crypto40ABI,
    functionName: "allowance",
    args: [address as `0x${string}`, settlerAddress],
    query: {
      enabled: !!address && !!crypto40Address && !!settlerAddress,
    },
  });

  return {
    data: { balance: balance as bigint, allowance: allowance as bigint },
    isLoading: !address || isBalanceLoading || isAllowanceLoading,
  };
};
