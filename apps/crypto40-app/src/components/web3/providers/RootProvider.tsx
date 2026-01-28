"use client";

import { ReactNode } from "react";
import { Providers } from "./Providers";
import { Crypto40Provider } from "../../../contexts/crypto40Context";
import { OrderStatusProvider } from "../../../contexts/orderStatusContext";
import { CoinbaseDataProvider } from "../../../contexts/coinbaseDataContext";

interface RootProviderProps {
  children: ReactNode;
}

export function RootProvider({ children }: RootProviderProps) {
  return (
    <Providers>
      <CoinbaseDataProvider>
        <OrderStatusProvider>
          <Crypto40Provider>{children}</Crypto40Provider>
        </OrderStatusProvider>
      </CoinbaseDataProvider>
    </Providers>
  );
}
