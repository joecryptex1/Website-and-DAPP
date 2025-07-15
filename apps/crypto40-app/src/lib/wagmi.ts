import { http, createConfig } from "wagmi";
import { mainnet, sepolia, arbitrum, polygon } from "wagmi/chains";
import { metaMask, walletConnect, coinbaseWallet, injected } from "wagmi/connectors";

// WalletConnect Project ID - you should get this from https://cloud.walletconnect.com
const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "202d4be6ba30a3728d439b4a2c2f6f98";

let cachedConfig: ReturnType<typeof createConfig> | null = null;

function createWagmiConfig() {
  if (cachedConfig) {
    return cachedConfig;
  }

  cachedConfig = createConfig({
    chains: [mainnet, sepolia, arbitrum, polygon],
    connectors: [
      metaMask(),
      walletConnect({
        projectId,
        metadata: {
          name: "Crypto40",
          description: "Crypto40 DeFi Application",
          url: typeof window !== "undefined" ? window.location.origin : "",
          icons: ["https://walletconnect.com/walletconnect-logo.png"],
        },
      }),
      coinbaseWallet({
        appName: "Crypto40",
        appLogoUrl: "https://walletconnect.com/walletconnect-logo.png",
      }),
      injected({
        target() {
          return {
            id: "rainbow",
            name: "Rainbow",
            provider:
              typeof window !== "undefined" && (window as { ethereum?: { isRainbow?: boolean } }).ethereum?.isRainbow
                ? (window as { ethereum: any }).ethereum // eslint-disable-line @typescript-eslint/no-explicit-any
                : undefined,
          };
        },
      }),
    ],
    transports: {
      [mainnet.id]: http(),
      [sepolia.id]: http(),
      [arbitrum.id]: http(),
      [polygon.id]: http(),
    },
  });

  return cachedConfig;
}

export const config = createWagmiConfig();

declare module "wagmi" {
  interface Register {
    config: typeof config;
  }
}
