import { createContext, useContext, useState, ReactNode } from "react";
import { Order } from "@prisma/client";
import OrderStatusModal from "../components/forms/OrderStatusModal";

interface OrderStatusContextType {
  showOrderStatus: (order: Order) => void;
  hideOrderStatus: () => void;
}

const OrderStatusContext = createContext<OrderStatusContextType | undefined>(undefined);

export function OrderStatusProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);

  const showOrderStatus = (order: Order) => {
    setCurrentOrder(order);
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
