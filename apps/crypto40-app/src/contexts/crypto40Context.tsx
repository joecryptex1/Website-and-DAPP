"use client";

import { createContext, useContext, useState, ReactNode } from "react";
import { SupportedSetTokens } from "../constants/tokens";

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

  // Mock data - in real app this would come from API/blockchain
  const snapshots: Snapshot[] = [
    {
      timestamp: Date.now(),
      components: { weth: 0.4, wbtc: 0.3, usdc: 0.2, link: 0.1 },
      price: 125.5,
    },
  ];

  const userCurrentSetToken: UserSetToken = {
    balance: BigInt(Math.floor(Math.random() * 1000)) * BigInt(10) ** BigInt(18),
    allowance: BigInt(Math.floor(Math.random() * 1000)) * BigInt(10) ** BigInt(18),
  };

  return (
    <Crypto40Context.Provider
      value={{
        selectedSetToken,
        setSelectedSetToken,
        snapshots,
        userCurrentSetToken,
      }}
    >
      {children}
    </Crypto40Context.Provider>
  );
};
