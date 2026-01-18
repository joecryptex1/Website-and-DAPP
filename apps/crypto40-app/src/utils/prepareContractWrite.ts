"use client";

import { simulateContract, estimateGas, estimateFeesPerGas } from "wagmi/actions";
import { encodeFunctionData, type Abi } from "viem";
import { config } from "@/lib/wagmi";

interface PrepareContractWriteParams<TAbi extends Abi> {
  chainId: number;
  account: `0x${string}`;
  address: `0x${string}`;
  abi: TAbi;
  functionName: string;
  args: unknown[];
  /** Buffer percentage for gas limit (default: 20) */
  gasBuffer?: number;
  /** Buffer percentage for gas prices (default: 10) */
  gasPriceBuffer?: number;
}

interface PreparedTransaction {
  request: {
    chainId: number;
    address: `0x${string}`;
    abi: Abi;
    functionName: string;
    args: unknown[];
    account: `0x${string}`;
  };
  gas: bigint;
  maxFeePerGas: bigint | undefined;
  maxPriorityFeePerGas: bigint | undefined;
  type: "eip1559";
  debug: {
    estimatedGas: string;
    gasWithBuffer: string;
    maxFeePerGas: string | undefined;
    maxFeePerGasWithBuffer: string | undefined;
    maxPriorityFeePerGas: string | undefined;
    maxPriorityFeePerGasWithBuffer: string | undefined;
  };
}

/**
 * Prepares a contract write transaction with explicit gas estimation.
 *
 * This utility:
 * 1. Simulates the transaction to validate it will succeed
 * 2. Estimates gas using the configured RPC (not MetaMask's RPC)
 * 3. Estimates gas prices (maxFeePerGas, maxPriorityFeePerGas)
 * 4. Returns a fully prepared transaction that MetaMask can sign without re-estimating
 *
 * This prevents the intermittent "Internal JSON-RPC error" from MetaMask
 * when it tries to estimate gas using its own (potentially flaky) RPC connection.
 */
export const prepareContractWrite = async <TAbi extends Abi>({
  chainId,
  account,
  address,
  abi,
  functionName,
  args,
  gasBuffer = 20,
  gasPriceBuffer = 10,
}: PrepareContractWriteParams<TAbi>): Promise<PreparedTransaction> => {
  // Step 1: Simulate the transaction to validate it will succeed
  const { request } = await simulateContract(config, {
    chainId,
    address,
    abi,
    functionName,
    args,
    account,
  });

  // Step 2: Estimate gas using our configured RPC
  const gasEstimate = await estimateGas(config, {
    chainId,
    account,
    to: address,
    data: encodeFunctionData({
      abi,
      functionName,
      args,
    }),
  });

  // Step 3: Estimate gas fees (EIP-1559)
  const fees = await estimateFeesPerGas(config, { chainId });

  // Step 4: Apply buffers for safety
  const gasWithBuffer = (gasEstimate * BigInt(100 + gasBuffer)) / 100n;
  const maxFeePerGasWithBuffer = fees.maxFeePerGas
    ? (fees.maxFeePerGas * BigInt(100 + gasPriceBuffer)) / 100n
    : undefined;
  const maxPriorityFeePerGasWithBuffer = fees.maxPriorityFeePerGas
    ? (fees.maxPriorityFeePerGas * BigInt(100 + gasPriceBuffer)) / 100n
    : undefined;

  // Build debug info for logging
  const debug = {
    estimatedGas: gasEstimate.toString(),
    gasWithBuffer: gasWithBuffer.toString(),
    maxFeePerGas: fees.maxFeePerGas?.toString(),
    maxFeePerGasWithBuffer: maxFeePerGasWithBuffer?.toString(),
    maxPriorityFeePerGas: fees.maxPriorityFeePerGas?.toString(),
    maxPriorityFeePerGasWithBuffer: maxPriorityFeePerGasWithBuffer?.toString(),
  };

  // Return prepared transaction (excluding gasPrice from request to avoid EIP-1559 conflicts)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { gasPrice: _gasPrice, ...requestWithoutGasPrice } = request;

  return {
    request: requestWithoutGasPrice as PreparedTransaction["request"],
    gas: gasWithBuffer,
    maxFeePerGas: maxFeePerGasWithBuffer,
    maxPriorityFeePerGas: maxPriorityFeePerGasWithBuffer,
    type: "eip1559",
    debug,
  };
};
