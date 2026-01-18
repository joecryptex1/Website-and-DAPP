"use client";

import { simulateContract, estimateGas, estimateFeesPerGas } from "wagmi/actions";
import { encodeFunctionData, type Abi, type ContractFunctionName, type ContractFunctionArgs } from "viem";
import { config } from "@/lib/wagmi";

type WritableMutability = "nonpayable" | "payable";

interface PrepareContractWriteParams<
  TAbi extends Abi,
  TFunctionName extends ContractFunctionName<TAbi, WritableMutability>,
> {
  chainId: number;
  account: `0x${string}`;
  address: `0x${string}`;
  abi: TAbi;
  functionName: TFunctionName;
  args: ContractFunctionArgs<TAbi, WritableMutability, TFunctionName>;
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
    args: readonly unknown[];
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

// Type for simulateContract's second parameter (extracted for cleaner assertion)
type SimulateParams = Parameters<typeof simulateContract>[1];
type EncodeParams = Parameters<typeof encodeFunctionData>[0];

/**
 * Prepares a contract write transaction with explicit gas estimation.
 *
 * This utility:
 * 1. Simulates the transaction to validate it will succeed
 * 2. Estimates gas using the configured RPC
 * 3. Estimates gas prices (maxFeePerGas, maxPriorityFeePerGas)
 * 4. Returns a fully prepared transaction
 *
 * Note: Type assertions are used internally because wagmi's UnionEvaluate types
 * don't resolve with generic parameters. Callers still get full type safety
 * for functionName and args through the generic constraints.
 */
export const prepareContractWrite = async <
  const TAbi extends Abi,
  TFunctionName extends ContractFunctionName<TAbi, WritableMutability>,
>({
  chainId,
  account,
  address,
  abi,
  functionName,
  args,
  gasBuffer = 20,
  gasPriceBuffer = 10,
}: PrepareContractWriteParams<TAbi, TFunctionName>): Promise<PreparedTransaction> => {
  const { request } = await simulateContract(config, {
    chainId,
    address,
    abi,
    functionName,
    args,
    account,
  } as SimulateParams);

  const gasEstimate = await estimateGas(config, {
    chainId,
    account,
    to: address,
    data: encodeFunctionData({
      abi,
      functionName,
      args,
    } as EncodeParams),
  });

  const fees = await estimateFeesPerGas(config, { chainId });

  const gasWithBuffer = (gasEstimate * BigInt(100 + gasBuffer)) / 100n;
  const maxFeePerGasWithBuffer = fees.maxFeePerGas
    ? (fees.maxFeePerGas * BigInt(100 + gasPriceBuffer)) / 100n
    : undefined;
  const maxPriorityFeePerGasWithBuffer = fees.maxPriorityFeePerGas
    ? (fees.maxPriorityFeePerGas * BigInt(100 + gasPriceBuffer)) / 100n
    : undefined;

  const debug = {
    estimatedGas: gasEstimate.toString(),
    gasWithBuffer: gasWithBuffer.toString(),
    maxFeePerGas: fees.maxFeePerGas?.toString(),
    maxFeePerGasWithBuffer: maxFeePerGasWithBuffer?.toString(),
    maxPriorityFeePerGas: fees.maxPriorityFeePerGas?.toString(),
    maxPriorityFeePerGasWithBuffer: maxPriorityFeePerGasWithBuffer?.toString(),
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { gasPrice: _gasPrice, ...requestWithoutGasPrice } = request;

  return {
    request: requestWithoutGasPrice as unknown as PreparedTransaction["request"],
    gas: gasWithBuffer,
    maxFeePerGas: maxFeePerGasWithBuffer,
    maxPriorityFeePerGas: maxPriorityFeePerGasWithBuffer,
    type: "eip1559",
    debug,
  };
};
