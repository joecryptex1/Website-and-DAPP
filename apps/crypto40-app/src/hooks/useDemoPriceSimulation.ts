import { useState, useEffect, useCallback, useRef } from "react";

interface DemoPriceSimulationProps {
  basePrice: number;
  variancePercent?: number;
  updateInterval?: number;
  enabled: boolean;
}

export const useDemoPriceSimulation = ({
  basePrice,
  variancePercent = 20,
  updateInterval = 3000,
  enabled,
}: DemoPriceSimulationProps) => {
  const [simulatedPrice, setSimulatedPrice] = useState(basePrice);
  const [isSimulating, setIsSimulating] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const basePriceRef = useRef(basePrice);

  useEffect(() => {
    basePriceRef.current = basePrice;
    if (!isSimulating && enabled) {
      setSimulatedPrice(basePrice);
    }
  }, [basePrice, isSimulating, enabled]);

  const generateRandomPrice = useCallback(() => {
    const currentBase = basePriceRef.current;
    if (currentBase <= 0) return currentBase;

    const variance = (variancePercent / 100) * currentBase;
    const minPrice = currentBase - variance;
    const maxPrice = currentBase + variance;

    const randomPrice = minPrice + Math.random() * (maxPrice - minPrice);

    return Math.round(randomPrice * 100) / 100;
  }, [variancePercent]);

  const startSimulation = useCallback(() => {
    if (!enabled || isSimulating || intervalRef.current) return;

    setIsSimulating(true);

    intervalRef.current = setInterval(() => {
      const newPrice = generateRandomPrice();
      setSimulatedPrice(newPrice);
    }, updateInterval);
  }, [enabled, isSimulating, generateRandomPrice, updateInterval]);

  const stopSimulation = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsSimulating(false);
    setSimulatedPrice(basePriceRef.current);
  }, []);

  useEffect(() => {
    if (enabled && basePrice > 0) {
      startSimulation();
    } else {
      stopSimulation();
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [enabled, basePrice, startSimulation, stopSimulation]);

  return {
    simulatedPrice: enabled ? simulatedPrice : basePrice,
    isSimulating: enabled && isSimulating,
    startSimulation,
    stopSimulation,
  };
};
