import { http, createConfig } from "wagmi";
import { arbitrum, arbitrumSepolia, base, baseSepolia, type Chain } from "wagmi/chains";
import { metaMask, coinbaseWallet, injected, walletConnect } from "wagmi/connectors";

const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;
const rawChainName = process.env.NEXT_PUBLIC_CHAIN_NAME;
const chainName = rawChainName?.replace(/['"]/g, "").trim();
const chainId = process.env.NEXT_PUBLIC_CHAIN_ID;
const chainRpcUrl = process.env.NEXT_PUBLIC_CHAIN_RPC_URL;

if (!projectId) {
  console.warn("WalletConnect Project ID is not set. Some wallets will be disabled.");
}

if (!chainName || !chainId) {
  console.warn("Chain configuration not set. Please set NEXT_PUBLIC_CHAIN_NAME and NEXT_PUBLIC_CHAIN_ID.");
}

console.log("Wagmi Config - Chain Name:", chainName, "Chain ID:", chainId, "RPC URL:", chainRpcUrl);

// Chain Configurations
// Anvil local development chain (default chainId is 31337)
const anvil: Chain = {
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
  },
};

// All supported chains mapped by name
const chainsByName: Record<string, Chain> = {
  arbitrum: arbitrum,
  "arbitrum-sepolia": arbitrumSepolia,
  base: base,
  "base-sepolia": baseSepolia,
  anvil: anvil,
};

// Get the active chain based on environment
const getActiveChain = (): Chain => {
  const chain = chainsByName[chainName || ""];
  if (!chain) {
    console.warn(`Unknown chain name: "${chainName}". Defaulting to arbitrum-sepolia.`);
    return arbitrumSepolia;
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
  const otherChains = [arbitrumSepolia, baseSepolia, arbitrum, base, anvil].filter((c) => c.id !== activeChain.id);
  const allChains: [Chain, ...Chain[]] = [activeChain, ...otherChains];

  // HTTP transport options for better reliability
  // - retryCount: retry failed requests up to 3 times
  // - retryDelay: wait 150ms between retries (increases exponentially)
  // - timeout: allow 20 seconds for RPC responses (gas estimation can be slow)
  const httpOptions = {
    retryCount: 3,
    retryDelay: 150,
    timeout: 20_000,
  };

  // Use custom RPC URL for the active chain if provided, default http() for others
  const transports: Record<number, ReturnType<typeof http>> = {
    [arbitrumSepolia.id]: http(
      activeChain.id === arbitrumSepolia.id && chainRpcUrl ? chainRpcUrl : undefined,
      httpOptions,
    ),
    [baseSepolia.id]: http(activeChain.id === baseSepolia.id && chainRpcUrl ? chainRpcUrl : undefined, httpOptions),
    [arbitrum.id]: http(activeChain.id === arbitrum.id && chainRpcUrl ? chainRpcUrl : undefined, httpOptions),
    [base.id]: http(activeChain.id === base.id && chainRpcUrl ? chainRpcUrl : undefined, httpOptions),
    [anvil.id]: http("http://localhost:8545", httpOptions),
  };

  return createConfig({
    chains: allChains,
    connectors,
    transports,
    batch: {
      multicall: true,
    },
  });
};

export const config = createEnvironmentConfig();
