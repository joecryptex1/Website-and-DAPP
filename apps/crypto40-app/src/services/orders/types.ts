/**
 * Order Service Types
 *
 * Shared types and interfaces for the order service abstraction layer.
 * These types are used by both DemoOrderService and OnChainOrderService.
 */

export type OrderStatus = "OPEN" | "TAKEN" | "FILLING" | "CANCELLED" | "COMPLETED" | "EXPIRED";

export type OrderType = "BUY" | "SELL";

export interface CreateOrderInput {
  /** Amount of tokens to trade (in wei/smallest unit for on-chain, decimal string for demo) */
  amount: string;
  orderType: OrderType;
  /** Maximum acceptable slippage in basis points (e.g., 150 = 1.5%) */
  maxSlippage: number;
  userAddress: string;

  // Demo mode specific fields (optional for on-chain)
  tokenSent?: string;
  tokenSentAddress?: string;
  tokenSentAmount?: string;
  tokenReceived?: string;
  tokenReceivedAddress?: string;
  tokenReceivedAmount?: string;
  fee?: string;
  price?: string;
}

export interface OrderResult {
  /** Unique order identifier (database ID for demo, on-chain orderId for on-chain) */
  orderId: string;
  transactionHash: string;
  status: OrderStatus;
  type: OrderType;
  userAddress: string;

  tokenSent: string;
  tokenSentAddress: string;
  tokenSentAmount: string;
  tokenReceived: string;
  tokenReceivedAddress: string;
  tokenReceivedAmount: string;
  fee: string;
  marketMaker?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Callback function for order status updates
 */
export type OrderStatusCallback = (status: OrderStatus, order?: OrderResult) => void;

/**
 * Order service interface that both demo and on-chain implementations must follow.
 */
export interface IOrderService {
  /**
   * Creates a new order.
   * @param input - Order creation parameters
   * @returns Promise resolving to the created order result
   */
  createOrder(input: CreateOrderInput): Promise<OrderResult>;

  /**
   * Gets the current status of an order.
   * @param orderId - The order ID to check
   * @returns Promise resolving to the order status
   */
  getOrderStatus(orderId: string): Promise<OrderStatus>;

  /**
   * Gets full order details by ID.
   * @param orderId - The order ID to fetch
   * @returns Promise resolving to the order result, or null if not found
   */
  getOrder(orderId: string): Promise<OrderResult | null>;

  /**
   * Starts polling for order status changes.
   * @param orderId - The order ID to poll
   * @param callback - Function called when status changes
   * @param intervalMs - Polling interval in milliseconds (default: 10000)
   * @returns Cleanup function to stop polling
   */
  pollOrderStatus(orderId: string, callback: OrderStatusCallback, intervalMs?: number): () => void;

  /**
   * Cancels an order (if supported and order is in cancellable state).
   * @param orderId - The order ID to cancel
   * @returns Promise resolving to true if cancelled successfully
   */
  cancelOrder?(orderId: string): Promise<boolean>;
}

export const mapDemoStatus = (status: string): OrderStatus => {
  switch (status.toUpperCase()) {
    case "OPEN":
      return "OPEN";
    case "FILLING":
      return "FILLING";
    case "FILLED":
      return "COMPLETED"; // Demo FILLED maps to COMPLETED
    case "CANCELLED":
      return "CANCELLED";
    case "COMPLETED":
      return "COMPLETED";
    case "EXPIRED":
      return "EXPIRED";
    default:
      return "OPEN";
  }
};

/**
 * Maps on-chain contract status (uint8) to unified status
 * Contract enum: OPEN=0, TAKEN=1, CANCELLED=2, COMPLETED=3, EXPIRED=4
 */
export const mapOnChainStatus = (statusValue: number): OrderStatus => {
  switch (statusValue) {
    case 0:
      return "OPEN";
    case 1:
      return "TAKEN";
    case 2:
      return "CANCELLED";
    case 3:
      return "COMPLETED";
    case 4:
      return "EXPIRED";
    default:
      return "OPEN";
  }
};

export const mapSubgraphStatus = (status: string): OrderStatus => {
  switch (status.toUpperCase()) {
    case "OPEN":
      return "OPEN";
    case "TAKEN":
      return "TAKEN";
    case "CANCELLED":
      return "CANCELLED";
    case "COMPLETED":
      return "COMPLETED";
    case "EXPIRED":
      return "EXPIRED";
    default:
      return "OPEN";
  }
};
