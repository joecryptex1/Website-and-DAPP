"use client";

import { createContext, useContext, useState, ReactNode } from "react";
import { SupportedSetTokens } from "../constants/tokens";
import { useCrypto40Balance } from "../hooks/useCrypto40Balance";

interface UserSetToken {
  balance: bigint;
  allowance: bigint;
}

interface Snapshot {
  timestamp: number;
  components: Record<string, number>;
  price: number;
}

interface Crypto40ContextType {
  selectedSetToken: SupportedSetTokens;
  setSelectedSetToken: (token: SupportedSetTokens) => void;
  snapshots: Snapshot[] | null;
  userCurrentSetToken: UserSetToken | null;
  isLoading: boolean;
  isDemoMode: boolean;
}

const Crypto40Context = createContext<Crypto40ContextType | undefined>(undefined);

export const useCrypto40Context = () => {
  const context = useContext(Crypto40Context);
  if (context === undefined) {
    throw new Error("useCrypto40Context must be used within a Crypto40Provider");
  }
  return context;
};

export const Crypto40Provider = ({ children }: { children: ReactNode }) => {
  const [selectedSetToken, setSelectedSetToken] = useState<SupportedSetTokens>(SupportedSetTokens.crypto40);
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  const { data: crypto40Balance, isLoading } = useCrypto40Balance();

  const snapshots: Snapshot[] = [
    {
      timestamp: Date.now(),
      components: { weth: 0.4, wbtc: 0.3, usdc: 0.2, link: 0.1 },
      price: 125.5,
    },
  ];

  const userCurrentSetToken: UserSetToken | null = crypto40Balance
    ? {
        balance: crypto40Balance.balance,
        allowance: crypto40Balance.allowance,
      }
    : null;

  return (
    <Crypto40Context.Provider
      value={{
        selectedSetToken,
        setSelectedSetToken,
        snapshots,
        userCurrentSetToken,
        isLoading,
        isDemoMode,
      }}
    >
      {children}
    </Crypto40Context.Provider>
  );
};
