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
    address: "0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9",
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
