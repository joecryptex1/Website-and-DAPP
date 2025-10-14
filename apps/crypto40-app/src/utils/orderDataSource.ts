/**
 *
 * Possible data sources:
 * - NEXT_PUBLIC_DEMO_MODE is true: Database
 * - NEXT_PUBLIC_DEMO_MODE is false: Subgraph
 */

import { UserOrder } from "../hooks/useUserOrders";

export const fetchOrdersFromDatabase = async (userAddress: string): Promise<UserOrder[]> => {
  try {
    // TODO: Add orderTo query parameter to the API for server-side filtering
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

/**
 * TODO: Implement subgraph integration
 */
export const fetchOrdersFromSubgraph = async (userAddress: string): Promise<UserOrder[]> => {
  console.log("Fetching orders from subgraph for user:", userAddress);
  return [];
};

export const fetchOrders = async (userAddress: string): Promise<UserOrder[]> => {
  const isDemoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

  if (isDemoMode) {
    return fetchOrdersFromDatabase(userAddress);
  } else {
    return fetchOrdersFromSubgraph(userAddress);
  }
};

/**
 * TODO: Implement when subgraph schema is defined
 * Map subgraph response fields to UserOrder interface
 */
// // eslint-disable-next-line @typescript-eslint/no-unused-vars
// const transformSubgraphOrder = (subgraphOrder: any): UserOrder => {
//   return {
//     id: subgraphOrder.id,
//     status: subgraphOrder.status,
//     price: subgraphOrder.price,
//     amount: subgraphOrder.amount,
//     date: subgraphOrder.date,
//     orderTo: subgraphOrder.orderTo,
//     transactionId: subgraphOrder.transactionId,
//     type: subgraphOrder.type,
//     marketMaker: subgraphOrder.marketMaker,
//     fee: subgraphOrder.fee,
//     tokenSent: subgraphOrder.tokenSent,
//     tokenSentAddress: subgraphOrder.tokenSentAddress,
//     tokenSentAmount: subgraphOrder.tokenSentAmount,
//     tokenReceived: subgraphOrder.tokenReceived,
//     tokenReceivedAddress: subgraphOrder.tokenReceivedAddress,
//     tokenReceivedAmount: subgraphOrder.tokenReceivedAmount,
//     createdAt: subgraphOrder.createdAt,
//     updatedAt: subgraphOrder.updatedAt,
//   };
// };
