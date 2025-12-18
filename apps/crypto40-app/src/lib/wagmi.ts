import { http, createConfig } from "wagmi";
import { arbitrum, arbitrumSepolia, type Chain } from "wagmi/chains";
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

console.log("Wagmi Config - Chain Name:", chainName, "Chain ID:", chainId, "RPC URL:", arbitrumRpcUrl);

// Chain Configurations
// Note: Default Anvil uses chainId 31337, but some setups use 1337
// Check your anvil config with `cast chain-id`
const anvil: Chain = {
  id: 1337,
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
  },
};

// Use the standard arbitrumSepolia chain with custom RPC if provided
const customArbitrumSepolia: Chain = {
  ...arbitrumSepolia,
  rpcUrls: {
    ...arbitrumSepolia.rpcUrls,
    default: {
      http: [arbitrumRpcUrl || "https://sepolia-rollup.arbitrum.io/rpc"],
    },
  },
};

// All supported chains mapped by name
const chainsByName: Record<string, Chain> = {
  arbitrum: arbitrum,
  "arbitrum-sepolia": customArbitrumSepolia,
  anvil: anvil,
};

// Get the active chain based on environment
const getActiveChain = (): Chain => {
  const chain = chainsByName[chainName || ""];
  if (!chain) {
    console.warn(`Unknown chain name: "${chainName}". Defaulting to arbitrum-sepolia.`);
    return customArbitrumSepolia;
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

  const activeChain = getActiveChain();

  // Include all supported chains so wagmi can read contracts on any of them
  // The active chain is listed first (default)
  const allChains: [Chain, ...Chain[]] =
    activeChain.id === customArbitrumSepolia.id
      ? [customArbitrumSepolia, arbitrum, anvil]
      : activeChain.id === arbitrum.id
        ? [arbitrum, customArbitrumSepolia, anvil]
        : [anvil, customArbitrumSepolia, arbitrum];

  // Create transports for all chains
  const transports: Record<number, ReturnType<typeof http>> = {
    [customArbitrumSepolia.id]: http(arbitrumRpcUrl || "https://sepolia-rollup.arbitrum.io/rpc"),
    [arbitrum.id]: http(),
    [anvil.id]: http("http://localhost:8545"),
  };

  return createConfig({
    chains: allChains,
    connectors,
    transports,
  });
};

export const config = createEnvironmentConfig();
