import { getDefaultConfig, Theme } from "@rainbow-me/rainbowkit";
import { mainnet, sepolia, arbitrum, arbitrumSepolia, polygon, polygonAmoy } from "wagmi/chains";

export const rainbowKitConfig = getDefaultConfig({
  appName: "Crypto40",
  projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "",
  chains: [mainnet, sepolia, arbitrum, arbitrumSepolia, polygon, polygonAmoy],
  ssr: true,
});

export const rainbowKitTheme = {
  accentColor: "#3b82f6", // Blue
  accentColorForeground: "white",
  actionButtonBorderRadius: 8,
  borderRadius: 8,
  fontStack: "system",
  overlayBlur: "small",
  modalSize: "wide",
};
