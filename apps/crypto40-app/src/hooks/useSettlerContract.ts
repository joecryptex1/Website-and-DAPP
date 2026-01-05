"use client";

import { useReadContract, useWriteContract, useTransaction } from "wagmi";
import { useAccount } from "wagmi";
import { SettlerABI } from "@/lib/abis";
import { useState, useEffect } from "react";

const CONTRACT_ADDRESSES = {
  settler: process.env.NEXT_PUBLIC_SETTLER_ADDRESS as `0x${string}`,
} as const;

export const useSettlerContract = () => {
  const [mounted, setMounted] = useState(false);
  const { address } = useAccount();

  console.log("User Address", address);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { data: isPaused, refetch: refetchPaused } = useReadContract({
    address: CONTRACT_ADDRESSES.settler,
    abi: SettlerABI,
    functionName: "paused",
    query: {
      enabled: mounted && !!CONTRACT_ADDRESSES.settler,
    },
  });

  const { data: owner } = useReadContract({
    address: CONTRACT_ADDRESSES.settler,
    abi: SettlerABI,
    functionName: "owner",
    query: {
      enabled: mounted && !!CONTRACT_ADDRESSES.settler,
    },
  });

  const { data: guardian } = useReadContract({
    address: CONTRACT_ADDRESSES.settler,
    abi: SettlerABI,
    functionName: "guardian",
    query: {
      enabled: mounted && !!CONTRACT_ADDRESSES.settler,
    },
  });

  const { data: token } = useReadContract({
    address: CONTRACT_ADDRESSES.settler,
    abi: SettlerABI,
    functionName: "TOKEN",
    query: {
      enabled: mounted && !!CONTRACT_ADDRESSES.settler,
    },
  });

  const { data: isAllowedInstitution, refetch: refetchInstitutionStatus } = useReadContract({
    address: CONTRACT_ADDRESSES.settler,
    abi: SettlerABI,
    functionName: "allowedInstitutions",
    args: address ? [address] : undefined,
    query: {
      enabled: mounted && !!CONTRACT_ADDRESSES.settler && !!address,
    },
  });

  const { data: isAllowedMarketMaker, refetch: refetchMarketMakerStatus } = useReadContract({
    address: CONTRACT_ADDRESSES.settler,
    abi: SettlerABI,
    functionName: "allowedMarketMakers",
    args: address ? [address] : undefined,
    query: {
      enabled: mounted && !!CONTRACT_ADDRESSES.settler && !!address,
    },
  });

  const { writeContract, data: transactionData, isPending: isTransactionPending } = useWriteContract();

  const { isSuccess: isTransactionSuccess } = useTransaction({
    hash: transactionData,
  });

  const pauseContract = () => {
    if (!CONTRACT_ADDRESSES.settler) return;
    writeContract({
      address: CONTRACT_ADDRESSES.settler,
      abi: SettlerABI,
      functionName: "pause",
    });
  };

  const unpauseContract = () => {
    if (!CONTRACT_ADDRESSES.settler) return;
    writeContract({
      address: CONTRACT_ADDRESSES.settler,
      abi: SettlerABI,
      functionName: "unpause",
    });
  };

  const setSlippageTolerance = (tolerance: bigint) => {
    if (!CONTRACT_ADDRESSES.settler) return;
    writeContract({
      address: CONTRACT_ADDRESSES.settler,
      abi: SettlerABI,
      functionName: "setSlippageTolerance",
      args: [tolerance],
    });
  };

  const setMarketMakerStatus = (marketMaker: `0x${string}`, allowed: boolean) => {
    if (!CONTRACT_ADDRESSES.settler) return;
    writeContract({
      address: CONTRACT_ADDRESSES.settler,
      abi: SettlerABI,
      functionName: "setMarketMakerStatus",
      args: [marketMaker, allowed],
    });
  };

  return {
    isPaused,
    owner,
    guardian,
    token,
    isAllowedInstitution: isAllowedInstitution ?? false,
    isAllowedMarketMaker: isAllowedMarketMaker ?? false,

    pauseContract,
    unpauseContract,
    setSlippageTolerance,
    setMarketMakerStatus,
    writeContract,
    isTransactionPending,
    isTransactionSuccess,

    refetchPaused,
    refetchInstitutionStatus,
    refetchMarketMakerStatus,

    contractAddress: CONTRACT_ADDRESSES.settler,
  };
};
