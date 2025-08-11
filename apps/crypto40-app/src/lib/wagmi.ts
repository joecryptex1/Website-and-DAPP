import { http, createConfig } from "wagmi";
import { arbitrum, arbitrumSepolia } from "wagmi/chains";
import { metaMask, coinbaseWallet, injected, walletConnect } from "wagmi/connectors";

const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;
const chainName = process.env.NEXT_PUBLIC_CHAIN_NAME;
const chainId = process.env.NEXT_PUBLIC_CHAIN_ID;

if (!projectId) {
  console.warn("WalletConnect Project ID is not set. Some wallets will be disabled.");
}

if (!chainName || !chainId) {
  console.warn("Chain configuration not set. Please set NEXT_PUBLIC_CHAIN_NAME and NEXT_PUBLIC_CHAIN_ID.");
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

// Create config based on chain name from environment
const createEnvironmentConfig = () => {
  if (chainName === "arbitrum") {
    return createConfig({
      chains: [arbitrum],
      connectors:
        typeof window !== "undefined"
          ? [
              metaMask(),
              coinbaseWallet({ appName: "Crypto40" }),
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
          : [],
      transports: {
        [arbitrum.id]: http(),
      },
    });
  } else if (chainName === "arbitrum-sepolia") {
    return createConfig({
      chains: [arbitrumSepolia],
      connectors:
        typeof window !== "undefined"
          ? [
              metaMask(),
              coinbaseWallet({ appName: "Crypto40" }),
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
          : [],
      transports: {
        [arbitrumSepolia.id]: http(),
      },
    });
  } else if (chainName === "anvil") {
    return createConfig({
      chains: [anvil],
      connectors:
        typeof window !== "undefined"
          ? [
              metaMask(),
              coinbaseWallet({ appName: "Crypto40" }),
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
          : [],
      transports: {
        [anvil.id]: http(),
      },
    });
  } else {
    // Default to development with both anvil and arbitrum-sepolia
    console.warn(`Unknown chain name: ${chainName}. Defaulting to development configuration.`);
    return createConfig({
      chains: [anvil, arbitrumSepolia],
      connectors:
        typeof window !== "undefined"
          ? [
              metaMask(),
              coinbaseWallet({ appName: "Crypto40" }),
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
          : [],
      transports: {
        [anvil.id]: http(),
        [arbitrumSepolia.id]: http(),
      },
    });
  }
};

export const config = createEnvironmentConfig();

declare module "wagmi" {
  interface Register {
    config: typeof config;
  }
}
