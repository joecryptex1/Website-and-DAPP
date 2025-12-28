import { createContext, useContext, useState, ReactNode } from "react";
import { Order } from "@prisma/client";
import OrderStatusModal from "../components/forms/OrderStatusModal";
import { OrderResult } from "../services/orders";

type UnifiedOrder = Order | OrderResult;

interface OrderStatusContextType {
  showOrderStatus: (order: UnifiedOrder) => void;
  hideOrderStatus: () => void;
}

const OrderStatusContext = createContext<OrderStatusContextType | undefined>(undefined);

const transformToOrder = (order: UnifiedOrder): Order => {
  if ("id" in order && "transactionId" in order) {
    return order as Order;
  }

  const orderResult = order as OrderResult;
  return {
    id: orderResult.orderId,
    status: orderResult.status as Order["status"],
    price: orderResult.tokenSentAmount as unknown as Order["price"],
    amount: orderResult.tokenReceivedAmount as unknown as Order["amount"],
    date: new Date(orderResult.createdAt),
    orderTo: orderResult.userAddress,
    transactionId: orderResult.transactionHash,
    type: orderResult.type === "BUY" ? "ISSUE" : "REDEEM",
    marketMaker: orderResult.marketMaker || "",
    fee: orderResult.fee as unknown as Order["fee"],
    tokenSent: orderResult.tokenSent,
    tokenSentAddress: orderResult.tokenSentAddress,
    tokenSentAmount: orderResult.tokenSentAmount as unknown as Order["tokenSentAmount"],
    createdAt: new Date(orderResult.createdAt),
    updatedAt: new Date(orderResult.updatedAt),
    tokenReceived: orderResult.tokenReceived,
    tokenReceivedAddress: orderResult.tokenReceivedAddress,
    tokenReceivedAmount: orderResult.tokenReceivedAmount as unknown as Order["tokenReceivedAmount"],
  } as Order;
};

export function OrderStatusProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);

  const showOrderStatus = (order: UnifiedOrder) => {
    const normalizedOrder = transformToOrder(order);
    setCurrentOrder(normalizedOrder);
    setIsOpen(true);
  };

  const hideOrderStatus = () => {
    setIsOpen(false);
    setCurrentOrder(null);
  };

  return (
    <OrderStatusContext.Provider value={{ showOrderStatus, hideOrderStatus }}>
      {children}
      {currentOrder && <OrderStatusModal isOpen={isOpen} onClose={hideOrderStatus} order={currentOrder} />}
    </OrderStatusContext.Provider>
  );
}

export function useOrderStatus() {
  const context = useContext(OrderStatusContext);
  if (context === undefined) {
    throw new Error("useOrderStatus must be used within an OrderStatusProvider");
  }
  return context;
}
