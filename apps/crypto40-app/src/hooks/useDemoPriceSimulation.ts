import { useState, useEffect, useCallback, useRef } from "react";

interface DemoPriceSimulationProps {
  basePrice: number;
  variancePercent?: number;
}

export const useDemoPriceSimulation = ({ basePrice, variancePercent = 20 }: DemoPriceSimulationProps) => {
  const [simulatedPrice, setSimulatedPrice] = useState(basePrice);
  const basePriceRef = useRef(basePrice);

  // Update base price ref whenever basePrice changes
  useEffect(() => {
    basePriceRef.current = basePrice;
  }, [basePrice]);

  const generateRandomPrice = useCallback(() => {
    const currentBase = basePriceRef.current;
    if (currentBase <= 0) return currentBase;

    const variance = (variancePercent / 100) * currentBase;
    const minPrice = currentBase - variance;
    const maxPrice = currentBase + variance;

    const randomPrice = minPrice + Math.random() * (maxPrice - minPrice);

    return Math.round(randomPrice * 100) / 100;
  }, [variancePercent]);

  const generateNewPrice = useCallback(() => {
    const newPrice = generateRandomPrice();
    console.log("Generated new random price:", newPrice, "from base:", basePriceRef.current);
    setSimulatedPrice(newPrice);
    return newPrice;
  }, [generateRandomPrice]);

  return {
    simulatedPrice,
    generateNewPrice,
  };
};
