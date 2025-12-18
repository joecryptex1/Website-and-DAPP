/**
 * Order Data Source
 *
 * Possible data sources:
 * - NEXT_PUBLIC_DEMO_MODE is true: Database (PostgreSQL via API)
 * - NEXT_PUBLIC_DEMO_MODE is false: Subgraph (GraphQL via Apollo Client)
 */

import { ApolloClient, InMemoryCache, gql, HttpLink } from "@apollo/client";
import { UserOrder } from "../hooks/useUserOrders";

const GET_USER_ORDERS = gql`
  query GetUserOrders($userAddress: Bytes!) {
    orders(where: { user: $userAddress }, orderBy: createdAt, orderDirection: desc) {
      id
      orderId
      user
      nonce
      status
      minReceived
      inputToken
      deposit
      openDeadline
      fillDeadline
      marketMaker
      transactionHash
      blockNumber
      blockTimestamp
      createdAt
      updatedAt
      takenAt
      filledAt
      cancelledAt
    }
  }
`;

// Subgraph Order type from GraphQL response
interface SubgraphOrder {
  id: string;
  orderId: string;
  user: string;
  nonce: string;
  status: "OPEN" | "TAKEN" | "FILLED" | "CANCELLED";
  minReceived: string;
  inputToken: string;
  deposit: string;
  openDeadline: string;
  fillDeadline: string;
  marketMaker: string | null;
  transactionHash: string;
  blockNumber: string;
  blockTimestamp: string;
  createdAt: string;
  updatedAt: string;
  takenAt: string | null;
  filledAt: string | null;
  cancelledAt: string | null;
}

/**
 * Transform subgraph order to UserOrder format
 * Maps subgraph fields to the existing UserOrder interface
 */
const transformSubgraphOrder = (order: SubgraphOrder): UserOrder => {
  // Determine order type based on inputToken
  // If inputToken is USDC/stablecoin, it's a BUY order (buying Crypto40)
  // If inputToken is Crypto40, it's a SELL order (selling Crypto40)
  // For now, we'll mark as BUY - this can be refined when we have token addresses
  const orderType = "BUY";

  return {
    id: order.id,
    status: order.status,
    price: "0", // Price calculated from minReceived/deposit if needed
    amount: order.deposit,
    date: new Date(Number(order.createdAt) * 1000).toISOString(),
    orderTo: order.user,
    transactionId: order.transactionHash,
    type: orderType,
    marketMaker: order.marketMaker || "",
    fee: "0", // Fee not tracked in subgraph currently
    tokenSent: order.inputToken,
    tokenSentAddress: order.inputToken,
    tokenSentAmount: order.deposit,
    tokenReceived: "", // Output token address
    tokenReceivedAddress: "",
    tokenReceivedAmount: order.minReceived,
    createdAt: new Date(Number(order.createdAt) * 1000).toISOString(),
    updatedAt: new Date(Number(order.updatedAt) * 1000).toISOString(),
  };
};

const createApolloClient = () => {
  const subgraphUrl = process.env.NEXT_PUBLIC_SUBGRAPH_URL;

  if (!subgraphUrl) {
    throw new Error("NEXT_PUBLIC_SUBGRAPH_URL environment variable is not set");
  }

  return new ApolloClient({
    link: new HttpLink({ uri: subgraphUrl }),
    cache: new InMemoryCache(),
  });
};

export const fetchOrdersFromDatabase = async (userAddress: string): Promise<UserOrder[]> => {
  try {
    const response = await fetch("/api/orders");

    if (!response.ok) {
      throw new Error(`Failed to fetch orders from database: ${response.statusText}`);
    }

    const allOrders: UserOrder[] = await response.json();
    const userOrders = allOrders.filter((order) => order.orderTo.toLowerCase() === userAddress.toLowerCase());

    return userOrders;
  } catch (error) {
    console.error("Error fetching orders from database:", error);
    throw error;
  }
};

export const fetchOrdersFromSubgraph = async (userAddress: string): Promise<UserOrder[]> => {
  try {
    const client = createApolloClient();

    const { data } = await client.query({
      query: GET_USER_ORDERS,
      variables: { userAddress: userAddress.toLowerCase() },
      fetchPolicy: "network-only",
    });

    if (!data?.orders) {
      return [];
    }

    return data.orders.map((order: SubgraphOrder) => transformSubgraphOrder(order));
  } catch (error) {
    console.error("Error fetching orders from subgraph:", error);
    throw error;
  }
};

export const fetchOrders = async (userAddress: string): Promise<UserOrder[]> => {
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  if (isDemoMode) {
    return fetchOrdersFromDatabase(userAddress);
  } else {
    return fetchOrdersFromSubgraph(userAddress);
  }
};
