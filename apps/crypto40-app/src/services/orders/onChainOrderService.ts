import { ApolloClient, InMemoryCache, gql, HttpLink } from "@apollo/client";
import { decodeEventLog, type Log } from "viem";
import { SettlerABI } from "@/lib/abis";
import type { IOrderService, CreateOrderInput, OrderResult, OrderStatus, OrderStatusCallback } from "./types";
import { mapSubgraphStatus } from "./types";

const GET_ORDER_BY_ID = gql`
  query GetOrderById($orderId: String!) {
    order(id: $orderId) {
      id
      orderId
      user
      nonce
      status
      expectedAmount
      deposit
      openDeadline
      fillDeadline
      orderType
      maxSlippage
      marketMaker
      transactionHash
      blockNumber
      blockTimestamp
      createdAt
      updatedAt
      takenAt
      filledAt
      cancelledAt
      completedAt
      expiredAt
    }
  }
`;

const GET_ORDERS_BY_USER = gql`
  query GetOrdersByUser($userAddress: Bytes!) {
    orders(where: { user: $userAddress }, orderBy: createdAt, orderDirection: desc) {
      id
      orderId
      user
      nonce
      status
      expectedAmount
      deposit
      openDeadline
      fillDeadline
      orderType
      maxSlippage
      marketMaker
      transactionHash
      blockNumber
      blockTimestamp
      createdAt
      updatedAt
      takenAt
      filledAt
      cancelledAt
      completedAt
      expiredAt
    }
  }
`;

interface SubgraphOrder {
  id: string;
  orderId: string;
  user: string;
  nonce: string;
  status: "OPEN" | "TAKEN" | "CANCELLED" | "COMPLETED" | "EXPIRED";
  expectedAmount: string;
  deposit: string;
  openDeadline: string;
  fillDeadline: string;
  orderType: string;
  maxSlippage: string;
  marketMaker: string | null;
  transactionHash: string;
  blockNumber: string;
  blockTimestamp: string;
  createdAt: string;
  updatedAt: string;
  takenAt: string | null;
  filledAt: string | null;
  cancelledAt: string | null;
  completedAt: string | null;
  expiredAt: string | null;
}

interface GetOrderResponse {
  order: SubgraphOrder | null;
}

interface GetOrdersResponse {
  orders: SubgraphOrder[];
}

export class OnChainOrderService implements IOrderService {
  private apolloClient: ApolloClient | null = null;

  private createApolloClient() {
    const subgraphUrl = process.env.NEXT_PUBLIC_SUBGRAPH_URL;
    if (!subgraphUrl) {
      return null;
    }
    return new ApolloClient({
      link: new HttpLink({ uri: subgraphUrl }),
      cache: new InMemoryCache(),
    });
  }

  private getApolloClient() {
    if (!this.apolloClient) {
      this.apolloClient = this.createApolloClient();
    }
    return this.apolloClient;
  }

  getCreateOrderParams(input: CreateOrderInput): {
    address: `0x${string}`;
    abi: typeof SettlerABI;
    functionName: "createOrder";
    args: [bigint, bigint, bigint];
  } {
    const settlerAddress = process.env.NEXT_PUBLIC_SETTLER_ADDRESS as `0x${string}`;
    if (!settlerAddress) {
      throw new Error("NEXT_PUBLIC_SETTLER_ADDRESS environment variable is not set");
    }

    const amount = BigInt(input.amount);
    const orderType = BigInt(input.orderType === "BUY" ? 0 : 1);
    const maxSlippage = BigInt(Math.round(input.maxSlippage * 100)); // Convert percentage to basis points

    return {
      address: settlerAddress,
      abi: SettlerABI,
      functionName: "createOrder",
      args: [amount, orderType, maxSlippage],
    };
  }

  /**
   * Parse OrderCreated event from transaction logs to get orderId.
   */
  parseOrderCreatedEvent(logs: Log[]): { orderId: string; transactionHash: string } | null {
    for (const log of logs) {
      try {
        const decoded = decodeEventLog({
          abi: SettlerABI,
          data: log.data,
          topics: log.topics,
        });

        if (decoded.eventName === "OrderCreated") {
          const args = decoded.args as { orderId: bigint };
          return {
            orderId: args.orderId.toString(),
            transactionHash: log.transactionHash || "",
          };
        }
      } catch {
        // Not the event we're looking for, continue
      }
    }
    return null;
  }

  async getOrderStatus(orderId: string): Promise<OrderStatus> {
    const order = await this.getOrder(orderId);
    return order?.status || "OPEN";
  }

  async getOrder(orderId: string): Promise<OrderResult | null> {
    try {
      const client = this.getApolloClient();
      if (!client) {
        return null;
      }

      const result = await client.query<GetOrderResponse>({
        query: GET_ORDER_BY_ID,
        variables: { orderId },
        fetchPolicy: "network-only",
      });

      if (!result.data?.order) {
        return null;
      }

      return this.transformSubgraphOrder(result.data.order);
    } catch (error) {
      console.error("Error fetching order from subgraph:", error);
      return null;
    }
  }

  async getOrdersByUser(userAddress: string): Promise<OrderResult[]> {
    try {
      const client = this.getApolloClient();
      if (!client) {
        return [];
      }

      const result = await client.query<GetOrdersResponse>({
        query: GET_ORDERS_BY_USER,
        variables: { userAddress: userAddress.toLowerCase() },
        fetchPolicy: "network-only",
      });

      if (!result.data?.orders) {
        return [];
      }

      return result.data.orders.map((order: SubgraphOrder) => this.transformSubgraphOrder(order));
    } catch (error) {
      console.error("Error fetching orders from subgraph:", error);
      return [];
    }
  }

  pollOrderStatus(orderId: string, callback: OrderStatusCallback, intervalMs = 10000): () => void {
    let isRunning = true;
    let lastStatus: OrderStatus | null = null;

    const poll = async () => {
      if (!isRunning) return;

      try {
        const order = await this.getOrder(orderId);
        if (order && order.status !== lastStatus) {
          lastStatus = order.status;
          callback(order.status, order);

          // Stop polling if order reached terminal state
          if (order.status === "COMPLETED" || order.status === "CANCELLED" || order.status === "EXPIRED") {
            isRunning = false;
            return;
          }
        }
      } catch (error) {
        console.error("Error polling order status:", error);
      }

      if (isRunning) {
        setTimeout(poll, intervalMs);
      }
    };

    poll();

    return () => {
      isRunning = false;
    };
  }

  /**
   * Get contract call parameters for cancelOrder.
   */
  getCancelOrderParams(orderId: string): {
    address: `0x${string}`;
    abi: typeof SettlerABI;
    functionName: "cancelOrder";
    args: [bigint];
  } {
    const settlerAddress = process.env.NEXT_PUBLIC_SETTLER_ADDRESS as `0x${string}`;
    if (!settlerAddress) {
      throw new Error("NEXT_PUBLIC_SETTLER_ADDRESS environment variable is not set");
    }

    return {
      address: settlerAddress,
      abi: SettlerABI,
      functionName: "cancelOrder",
      args: [BigInt(orderId)],
    };
  }

  /**
   * Create an OrderResult from a successful transaction.
   * Called after transaction is confirmed to build the result.
   */
  createOrderResultFromTransaction(orderId: string, transactionHash: string, input: CreateOrderInput): OrderResult {
    return {
      orderId,
      transactionHash,
      status: "OPEN",
      type: input.orderType,
      userAddress: input.userAddress,
      tokenSent: input.tokenSent || "",
      tokenSentAddress: input.tokenSentAddress || "",
      tokenSentAmount: input.tokenSentAmount || input.amount,
      tokenReceived: input.tokenReceived || "",
      tokenReceivedAddress: input.tokenReceivedAddress || "",
      tokenReceivedAmount: input.tokenReceivedAmount || "0",
      fee: input.fee || "0",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  /**
   * Derive effective status considering deadline expiration.
   * An order may be stored as OPEN but is effectively EXPIRED if the deadline has passed.
   */
  private deriveEffectiveStatus(order: SubgraphOrder): OrderStatus {
    const storedStatus = mapSubgraphStatus(order.status);

    // Only check expiration for OPEN or TAKEN orders
    if (storedStatus !== "OPEN" && storedStatus !== "TAKEN") {
      return storedStatus;
    }

    const now = Math.floor(Date.now() / 1000);
    const openDeadline = Number(order.openDeadline);
    const fillDeadline = Number(order.fillDeadline);

    // OPEN orders expire when openDeadline passes
    if (storedStatus === "OPEN" && now > openDeadline) {
      return "EXPIRED";
    }

    // TAKEN orders expire when fillDeadline passes
    if (storedStatus === "TAKEN" && now > fillDeadline) {
      return "EXPIRED";
    }

    return storedStatus;
  }

  private transformSubgraphOrder(order: SubgraphOrder): OrderResult {
    // Determine order type based on orderType field (0 = BUY/Issue, 1 = SELL/Redeem)
    const orderType = order.orderType === "0" ? "BUY" : "SELL";

    return {
      orderId: order.orderId,
      transactionHash: order.transactionHash,
      status: this.deriveEffectiveStatus(order),
      type: orderType,
      userAddress: order.user,
      tokenSent: orderType === "BUY" ? "USDC" : "CRYPTO40",
      tokenSentAddress: "",
      tokenSentAmount: order.deposit,
      tokenReceived: orderType === "BUY" ? "CRYPTO40" : "USDC",
      tokenReceivedAddress: "",
      tokenReceivedAmount: order.expectedAmount,
      fee: "0",
      marketMaker: order.marketMaker || undefined,
      createdAt: new Date(Number(order.createdAt) * 1000).toISOString(),
      updatedAt: new Date(Number(order.updatedAt) * 1000).toISOString(),
    };
  }
}
