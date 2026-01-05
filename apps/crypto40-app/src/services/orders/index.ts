import { DemoOrderService } from "./demoOrderService";
import { OnChainOrderService } from "./onChainOrderService";
import type { IOrderService } from "./types";

const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

let demoService: DemoOrderService | null = null;
let onChainService: OnChainOrderService | null = null;

/**
 * We are using order services to handle how we fetch Token Orders.
 * This returns the appropriate order service based on environment mode.
 */
export const getOrderService = (): IOrderService => {
  if (isDemoMode) {
    if (!demoService) {
      demoService = new DemoOrderService();
    }
    return demoService;
  } else {
    if (!onChainService) {
      onChainService = new OnChainOrderService();
    }
    return onChainService;
  }
};

/**
 * Returns the on-chain order service directly.
 * Use this when you need access to on-chain specific methods like getCreateOrderParams().
 */
export const getOnChainOrderService = (): OnChainOrderService => {
  if (!onChainService) {
    onChainService = new OnChainOrderService();
  }
  return onChainService;
};

/**
 * Returns the demo order service directly.
 * Use this when you need access to demo specific methods.
 */
export const getDemoOrderService = (): DemoOrderService => {
  if (!demoService) {
    demoService = new DemoOrderService();
  }
  return demoService;
};

export const isInDemoMode = (): boolean => isDemoMode;

export * from "./types";
export { DemoOrderService } from "./demoOrderService";
export { OnChainOrderService } from "./onChainOrderService";
