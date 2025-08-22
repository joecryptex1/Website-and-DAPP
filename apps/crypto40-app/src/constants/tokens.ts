export enum SupportedTokens {
  usdc = "usdc",
}

export enum SupportedSetTokens {
  crypto40 = "crypto40",
}

export enum SupportedComponents {
  usdc = "usdc",
}

export interface TokenData {
  symbol: string;
  name: string;
  decimals: number;
  icon: string;
  address: string;
}

export interface SetTokenData {
  symbol: string;
  name: string;
  decimals: number;
  icon: string;
  token: string;
}

export const TokenMetadata: Record<SupportedTokens, TokenData> = {
  [SupportedTokens.usdc]: {
    symbol: "USDC",
    name: "USDC",
    decimals: 6,
    icon: "/icons/usdc.png",
    address: "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512",
  },
};

export const SetTokenMetadata: Record<SupportedSetTokens, SetTokenData> = {
  [SupportedSetTokens.crypto40]: {
    symbol: "CRYPTO40",
    name: "Crypto40 Index",
    decimals: 18,
    icon: "/icons/crypto_40.png",
    token: process.env.NEXT_PUBLIC_CRYPTO40_ADDRESS || "",
  },
};

export const ComponentMetadata: Record<SupportedComponents, TokenData> = {
  [SupportedComponents.usdc]: TokenMetadata[SupportedTokens.usdc],
};
