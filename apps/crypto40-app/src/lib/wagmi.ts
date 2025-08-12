import { http, createConfig } from "wagmi";
import { arbitrum, arbitrumSepolia, mainnet, sepolia } from "wagmi/chains";
import { metaMask, coinbaseWallet, injected, walletConnect } from "wagmi/connectors";

const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;
const rawChainName = process.env.NEXT_PUBLIC_CHAIN_NAME;
const chainName = rawChainName?.replace(/['"]/g, "").trim();
const chainId = process.env.NEXT_PUBLIC_CHAIN_ID;
const arbitrumRpcUrl = process.env.NEXT_PUBLIC_ARBITRUM_RPC_URL;

if (!projectId) {
  console.warn("WalletConnect Project ID is not set. Some wallets will be disabled.");
}

if (!chainName || !chainId) {
  console.warn("Chain configuration not set. Please set NEXT_PUBLIC_CHAIN_NAME and NEXT_PUBLIC_CHAIN_ID.");
}

console.log("Wagmi Config - Chain Name:", chainName, "Chain ID:", chainId);

// Chain Configurations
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

const customArbitrumSepolia = {
  ...arbitrumSepolia,
  id: 421614,
  name: "Arbitrum Sepolia",
  rpcUrls: {
    default: {
      http: [arbitrumRpcUrl || "https://sepolia-rollup.arbitrum.io/rpc"],
    },
    public: {
      http: [arbitrumRpcUrl || "https://sepolia-rollup.arbitrum.io/rpc"],
    },
  },
} as const;

// All supported chains
const chains = {
  arbitrum: arbitrum,
  "arbitrum-sepolia": customArbitrumSepolia,
  anvil: anvil,
} as const;

// Get the active chain based on environment
const getActiveChain = () => {
  const chain = chains[chainName as keyof typeof chains];
  if (!chain) {
    console.warn(`Unknown chain name: "${chainName}". Defaulting to arbitrum-sepolia.`);
    return chains["arbitrum-sepolia"];
  }
  return chain;
};

const createEnvironmentConfig = () => {
  const connectors =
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
      : [];

  // Create transports for all chains
  const transports = {
    [arbitrum.id]: http(arbitrumRpcUrl),
    [customArbitrumSepolia.id]: http(customArbitrumSepolia.rpcUrls.default.http[0]),
    [anvil.id]: http(anvil.rpcUrls.default.http[0]),
  };

  const activeChain = getActiveChain();
  console.log("Active chain configuration:", {
    name: activeChain.name,
    id: activeChain.id,
    rpcUrl: activeChain.rpcUrls.default.http[0],
  });

  return createConfig({
    chains: [activeChain],
    connectors,
    transports,
  });
};

export const config = createEnvironmentConfig();
