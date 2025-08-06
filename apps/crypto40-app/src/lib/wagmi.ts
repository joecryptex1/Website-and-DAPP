import { http, createConfig } from "wagmi";
import { mainnet, sepolia, arbitrum, arbitrumSepolia, polygon, polygonAmoy } from "wagmi/chains";
import { metaMask, coinbaseWallet, injected, walletConnect } from "wagmi/connectors";

const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;

if (!projectId) {
  console.warn("WalletConnect Project ID is not set. Some wallets will be disabled.");
}

// Local Anvil chain configuration
const anvil = {
  id: 31337,
  name: "Anvil",
  nativeCurrency: {
    decimals: 18,
    name: "Ether",
    symbol: "ETH",
  },
  rpcUrls: {
    default: {
      http: ["http://localhost:8545"],
    },
    public: {
      http: ["http://localhost:8545"],
    },
  },
} as const;

let cachedConfig: ReturnType<typeof createConfig> | null = null;

function createWagmiConfig() {
  if (cachedConfig) {
    return cachedConfig;
  }

  // Ensure we're in a browser environment
  const isClient = typeof window !== "undefined" && typeof window.indexedDB !== "undefined";

  const connectors = isClient
    ? [
        metaMask(),
        coinbaseWallet({
          appName: "Crypto40",
        }),
        walletConnect({
          projectId: projectId || "",
          metadata: {
            name: "Crypto40",
            description: "Crypto40 DeFi Application",
            url: "https://cryptex.finance",
            icons: ["https://cryptex.finance/favicon.ico"],
          },
        }),
        injected(),
      ]
    : [];

  cachedConfig = createConfig({
    chains: [anvil, mainnet, sepolia, arbitrum, arbitrumSepolia, polygon, polygonAmoy],
    connectors,
    transports: {
      [anvil.id]: http(),
      [mainnet.id]: http(),
      [sepolia.id]: http(),
      [arbitrum.id]: http(),
      [arbitrumSepolia.id]: http(),
      [polygon.id]: http(),
      [polygonAmoy.id]: http(),
    },
  });

  return cachedConfig;
}

// Only create the config on the client side
export const config = typeof window !== "undefined" ? createWagmiConfig() : null;

declare module "wagmi" {
  interface Register {
    config: typeof config;
  }
}
