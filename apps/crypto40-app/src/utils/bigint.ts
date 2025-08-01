import { parseUnits, formatUnits } from "viem";

export class Big18Math {
  static readonly DECIMALS = 18;

  static fromFloatString(value: string): bigint {
    if (!value || value === "") return 0n;
    try {
      return parseUnits(value, this.DECIMALS);
    } catch {
      return 0n;
    }
  }

  static toFloatString(value: bigint): string {
    return formatUnits(value, this.DECIMALS);
  }

  static multiply(a: bigint, b: bigint): bigint {
    return (a * b) / 10n ** BigInt(this.DECIMALS);
  }

  static divide(a: bigint, b: bigint): bigint {
    if (b === 0n) return 0n;
    return (a * 10n ** BigInt(this.DECIMALS)) / b;
  }

  static add(a: bigint, b: bigint): bigint {
    return a + b;
  }

  static subtract(a: bigint, b: bigint): bigint {
    return a - b;
  }
}
