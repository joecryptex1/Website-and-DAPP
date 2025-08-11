import { useState, useEffect } from "react";
import { useReadContract } from "wagmi";
import { MockPriceOracleABI } from "../lib/abis";

export interface PriceOracleData {
  price: number;
  decimals: number;
  formattedPrice: number;
}

export const usePriceOracle = (oracleAddress?: `0x${string}`) => {
  const [data, setData] = useState<PriceOracleData>();
  const [isLoading, setIsLoading] = useState(true);

  // Read the latest price data
  const { data: priceData, isLoading: isPriceLoading } = useReadContract({
    address: oracleAddress,
    abi: MockPriceOracleABI,
    functionName: "getLatestRoundData",
  });

  // Read the decimals
  const { data: decimalsData, isLoading: isDecimalsLoading } = useReadContract({
    address: oracleAddress,
    abi: MockPriceOracleABI,
    functionName: "decimals",
  });

  useEffect(() => {
    if (priceData !== undefined && decimalsData !== undefined && oracleAddress) {
      const price = Number(priceData);
      const decimals = Number(decimalsData);

      // Calculate the formatted price by dividing by 10^decimals
      const formattedPrice = price / Math.pow(10, decimals);

      setData({
        price,
        decimals,
        formattedPrice,
      });
      setIsLoading(false);
    }
  }, [priceData, decimalsData, oracleAddress]);

  const isLoadingOverall = isPriceLoading || isDecimalsLoading || isLoading;

  return {
    data,
    isLoading: isLoadingOverall,
    price: data?.formattedPrice || 0,
    rawPrice: data?.price || 0,
    decimals: data?.decimals || 0,
  };
};
