import { getDefaultConfig, Theme } from "@rainbow-me/rainbowkit";
import { arbitrum, arbitrumSepolia } from "wagmi/chains";

const rawChainName = process.env.NEXT_PUBLIC_CHAIN_NAME;
// Remove any quotes and trim whitespace
const chainName = rawChainName?.replace(/['"]/g, "").trim();
const arbitrumRpcUrl = process.env.NEXT_PUBLIC_ARBITRUM_RPC_URL;

// Chain Configurations
// Note: Default Anvil uses chainId 31337, but some setups use 1337
const anvil = {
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

export const rainbowKitConfig = getDefaultConfig({
  appName: "Crypto40",
  projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "",
  chains: [getActiveChain()],
  ssr: true,
});

export const rainbowKitTheme: Theme = {
  blurs: {
    modalOverlay: "blur(4px)",
  },
  colors: {
    accentColor: "#3b82f6",
    accentColorForeground: "white",
    actionButtonBorder: "rgba(255, 255, 255, 0.1)",
    actionButtonBorderMobile: "rgba(255, 255, 255, 0.1)",
    actionButtonSecondaryBackground: "rgba(255, 255, 255, 0.06)",
    closeButton: "rgba(224, 232, 255, 0.6)",
    closeButtonBackground: "rgba(255, 255, 255, 0.06)",
    connectButtonBackground: "#3b82f6",
    connectButtonBackgroundError: "#ff494a",
    connectButtonInnerBackground: "linear-gradient(0deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.12))",
    connectButtonText: "white",
    connectButtonTextError: "white",
    connectionIndicator: "#30dc82",
    downloadBottomCardBackground:
      "linear-gradient(126deg, rgba(255, 255, 255, 0.12) 9.61%, rgba(255, 255, 255, 0.06) 91.25%)",
    downloadTopCardBackground:
      "linear-gradient(126deg, rgba(255, 255, 255, 0.12) 9.61%, rgba(255, 255, 255, 0.06) 91.25%)",
    error: "#ff494a",
    generalBorder: "rgba(255, 255, 255, 0.06)",
    generalBorderDim: "rgba(255, 255, 255, 0.06)",
    menuItemBackground: "rgba(224, 232, 255, 0.06)",
    modalBackdrop: "rgba(0, 0, 0, 0.5)",
    modalBackground: "rgba(255, 255, 255, 0.06)",
    modalBorder: "rgba(255, 255, 255, 0.06)",
    modalText: "white",
    modalTextSecondary: "rgba(224, 232, 255, 0.6)",
    modalTextDim: "rgba(224, 232, 255, 0.4)",
    profileAction: "rgba(255, 255, 255, 0.06)",
    profileActionHover: "rgba(255, 255, 255, 0.12)",
    profileForeground: "rgba(224, 232, 255, 0.6)",
    selectedOptionBorder: "#3b82f6",
    standby: "#ffd641",
  },
  fonts: {
    body: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif",
  },
  radii: {
    actionButton: "8px",
    connectButton: "8px",
    menuButton: "8px",
    modal: "8px",
    modalMobile: "8px",
  },
  shadows: {
    connectButton: "0px 4px 12px rgba(0, 0, 0, 0.11)",
    dialog: "0px 8px 32px rgba(0, 0, 0, 0.32)",
    profileDetailsAction: "0px 2px 6px rgba(37, 41, 50, 0.12)",
    selectedOption: "0px 2px 6px rgba(0, 0, 0, 0.24)",
    selectedWallet: "0px 2px 6px rgba(0, 0, 0, 0.24)",
    walletLogo: "0px 2px 16px rgba(0, 0, 0, 0.24)",
  },
};
