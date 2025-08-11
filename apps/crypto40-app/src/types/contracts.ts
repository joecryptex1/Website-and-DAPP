export interface Crypto40Contract {
  name(): Promise<string>;
  symbol(): Promise<string>;
  decimals(): Promise<number>;
  totalSupply(): Promise<bigint>;
  balanceOf(account: string): Promise<bigint>;
  transfer(to: string, amount: bigint): Promise<boolean>;
  transferFrom(from: string, to: string, amount: bigint): Promise<boolean>;
  approve(spender: string, amount: bigint): Promise<boolean>;
  allowance(owner: string, spender: string): Promise<bigint>;

  // Crypto40 specific functions
  transferable(): Promise<boolean>;
  admin(): Promise<string>;
  mint(to: string, amount: bigint): Promise<void>;
  burn(from: string, amount: bigint): Promise<void>;
  setTransferable(transferable: boolean): Promise<void>;
}

// export interface SettlerContract {
//   // Add settler contract functions
// }

export interface ContractAddresses {
  crypto40: string;
  settler: string;
}

export interface NetworkConfig {
  chainId: number;
  name: string;
  rpcUrl: string;
  blockExplorer: string;
  contracts: ContractAddresses;
}
