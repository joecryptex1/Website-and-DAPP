"use client";

import { WagmiProvider } from "wagmi";
import { RainbowKitProvider } from "@rainbow-me/rainbowkit";
import { config } from "../../../lib/wagmi";
import { rainbowKitTheme } from "../../../lib/rainbowkit";

export interface WalletProvidersProps {
  children: React.ReactNode;
}

export function WalletProviders({ children }: WalletProvidersProps) {
  // During SSR or if config is not available, render children without wallet providers
  if (!config) {
    return <>{children}</>;
  }

  return (
    <WagmiProvider config={config}>
      <RainbowKitProvider theme={rainbowKitTheme} locale="en-US">
        {children}
      </RainbowKitProvider>
    </WagmiProvider>
  );
}
