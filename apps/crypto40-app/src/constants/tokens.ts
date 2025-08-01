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
    address: "0xa0b86a33e6045f6d8c1b2d8d27c7b3e4c19e7c0e",
  },
};

export const SetTokenMetadata: Record<SupportedSetTokens, SetTokenData> = {
  [SupportedSetTokens.crypto40]: {
    symbol: "CRYPTO40",
    name: "Crypto40 Index",
    decimals: 18,
    icon: "/icons/crypto_40.png",
    token: "0x1234567890123456789012345678901234567890",
  },
};

export const ComponentMetadata: Record<SupportedComponents, TokenData> = {
  [SupportedComponents.usdc]: TokenMetadata[SupportedTokens.usdc],
};
