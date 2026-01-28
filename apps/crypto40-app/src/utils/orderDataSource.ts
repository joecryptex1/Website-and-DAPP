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

interface GetUserOrdersResponse {
  orders: SubgraphOrder[];
}

const transformSubgraphOrder = (order: SubgraphOrder): UserOrder => {
  // Determine order type based on orderType field from subgraph
  // orderType: 0 = BUY (Issue), 1 = SELL (Redeem)
  const type = order.orderType === "0" ? "ISSUE" : "REDEEM";

  return {
    id: order.id,
    orderId: order.orderId,
    status: order.status,
    price: "0",
    amount: order.deposit,
    date: new Date(Number(order.createdAt) * 1000).toISOString(),
    orderTo: order.user,
    transactionId: order.transactionHash,
    type,
    marketMaker: order.marketMaker || "",
    fee: "0",
    tokenSent: type === "ISSUE" ? "USDC" : "CRYPTEX40",
    tokenSentAddress: "",
    tokenSentAmount: order.deposit,
    tokenReceived: type === "ISSUE" ? "CRYPTEX40" : "USDC",
    tokenReceivedAddress: "",
    tokenReceivedAmount: order.expectedAmount,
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

    const result = await client.query<GetUserOrdersResponse>({
      query: GET_USER_ORDERS,
      variables: { userAddress: userAddress.toLowerCase() },
      fetchPolicy: "network-only",
    });

    const data = result.data as GetUserOrdersResponse | undefined;

    if (!data?.orders) {
      return [];
    }

    return data.orders.map(transformSubgraphOrder);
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
