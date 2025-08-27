"use client";

import { ReactNode } from "react";
import { Providers } from "./Providers";
import { Crypto40Provider } from "../../../contexts/crypto40Context";
import { OrderStatusProvider } from "../../../contexts/orderStatusContext";

interface RootProviderProps {
  children: ReactNode;
}

export function RootProvider({ children }: RootProviderProps) {
  return (
    <OrderStatusProvider>
      <Providers>
        <Crypto40Provider>{children}</Crypto40Provider>
      </Providers>
    </OrderStatusProvider>
  );
}
