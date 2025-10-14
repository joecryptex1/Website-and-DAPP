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

/**
 * Demo mode formatting utilities for database values
 * These handle values up to 12 digits without decimal conversion
 */
export class DemoMath {
  static fromFloatString(value: string): bigint {
    if (!value || value === "") return 0n;
    try {
      const num = parseFloat(value);
      return BigInt(Math.floor(num));
    } catch {
      return 0n;
    }
  }

  static toFloatString(value: bigint): string {
    return value.toString();
  }

  static formatBalance(balance: bigint): string {
    return balance.toString();
  }
}

/**
 * Smart formatting utility that chooses the right method based on mode
 */
export class SmartFormatter {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  static parseAmount(amount: string, decimals: number, isDemoMode: boolean): bigint {
    try {
      // Regular mode - handle decimals properly
      return parseUnits(amount, decimals);
    } catch (error) {
      console.error("Error parsing amount:", error);
      return BigInt(0);
    }
  }

  static formatBalance(balance: bigint, decimals: number, isDemoMode: boolean = false): string {
    if (isDemoMode) {
      return balance.toString();
    }
    return formatUnits(balance, decimals);
  }

  static formatForDisplay(
    balance: bigint,
    decimals: number,
    isDemoMode: boolean = false,
    maxDecimals: number = 4,
  ): string {
    const formatted = this.formatBalance(balance, decimals, isDemoMode);

    if (isDemoMode) {
      return formatted;
    }

    // This is for smart contract mode (real integration)
    const num = parseFloat(formatted);
    const fixed = num.toFixed(maxDecimals);
    // Remove trailing zeros after decimal point
    return fixed.replace(/\.?0+$/, "");
  }
}
