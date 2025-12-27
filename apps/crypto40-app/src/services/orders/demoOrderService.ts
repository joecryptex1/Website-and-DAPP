/**
 * Demo Order Service
 *
 * Handles order creation and status tracking in demo mode.
 * Uses REST API calls to the database backend.
 */

import type { IOrderService, CreateOrderInput, OrderResult, OrderStatus, OrderStatusCallback } from "./types";
import { mapDemoStatus } from "./types";

const STATUS_PROGRESSION: { status: OrderStatus; delayMs: number }[] = [
  { status: "OPEN", delayMs: 2000 },
  { status: "FILLING", delayMs: 2000 },
  { status: "COMPLETED", delayMs: 2000 },
];

const generateRandomAddress = (): string => {
  const randomBytes = new Uint8Array(20);
  crypto.getRandomValues(randomBytes);
  return "0x" + Array.from(randomBytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
};

const generateRandomTxHash = (): string => {
  return "0x" + Math.random().toString(16).slice(2) + Math.random().toString(16).slice(2);
};

export class DemoOrderService implements IOrderService {
  async createOrder(input: CreateOrderInput): Promise<OrderResult> {
    const orderData = {
      price: input.price || "0",
      amount: input.amount,
      orderTo: input.userAddress,
      type: input.orderType === "BUY" ? "ISSUE" : "REDEEM",
      marketMaker: generateRandomAddress(),
      fee: input.fee || "0",
      tokenSent: input.tokenSent || "",
      tokenSentAddress: input.tokenSentAddress || "",
      tokenSentAmount: input.tokenSentAmount || input.amount,
      tokenReceived: input.tokenReceived || "",
      tokenReceivedAddress: input.tokenReceivedAddress || "",
      tokenReceivedAmount: input.tokenReceivedAmount || "0",
    };

    const response = await fetch("/api/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(orderData),
    });

    const data = await response.json();

    if (!response.ok) {
      const errorMessage = data.details
        ? `Validation errors: ${data.details.join(", ")}`
        : data.error || "Failed to create order";
      throw new Error(errorMessage);
    }

    return this.transformApiResponse(data);
  }

  async getOrderStatus(orderId: string): Promise<OrderStatus> {
    const order = await this.getOrder(orderId);
    return order?.status || "OPEN";
  }

  async getOrder(orderId: string): Promise<OrderResult | null> {
    try {
      const response = await fetch(`/api/orders/${orderId}`);

      if (!response.ok) {
        if (response.status === 404) {
          return null;
        }
        throw new Error(`Failed to fetch order: ${response.statusText}`);
      }

      const data = await response.json();
      return this.transformApiResponse(data);
    } catch (error) {
      console.error("Error fetching order:", error);
      return null;
    }
  }

  pollOrderStatus(orderId: string, callback: OrderStatusCallback, intervalMs = 2000): () => void {
    let currentStepIndex = 0;
    let isRunning = true;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    console.log("Poll interval:", intervalMs);

    const progressToNextStep = async () => {
      if (!isRunning || currentStepIndex >= STATUS_PROGRESSION.length) {
        return;
      }

      const currentStep = STATUS_PROGRESSION[currentStepIndex];

      await this.updateOrderStatus(orderId, currentStep.status);

      const order = await this.getOrder(orderId);
      if (order) {
        callback(currentStep.status, order);
      } else {
        callback(currentStep.status);
      }

      currentStepIndex++;

      if (isRunning && currentStepIndex < STATUS_PROGRESSION.length) {
        const nextStep = STATUS_PROGRESSION[currentStepIndex];
        timeoutId = setTimeout(progressToNextStep, nextStep.delayMs);
      }
    };

    timeoutId = setTimeout(progressToNextStep, STATUS_PROGRESSION[0].delayMs);

    return () => {
      isRunning = false;
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }

  async cancelOrder(orderId: string): Promise<boolean> {
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: "CANCELLED" }),
      });

      return response.ok;
    } catch (error) {
      console.error("Error cancelling order:", error);
      return false;
    }
  }

  private async updateOrderStatus(orderId: string, newStatus: OrderStatus): Promise<void> {
    try {
      const apiStatus = this.mapStatusToApi(newStatus);

      const response = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: apiStatus }),
      });

      if (!response.ok) {
        console.error("Failed to update order status");
        return;
      }

      // For completed orders, update the user's demo balance
      if (newStatus === "COMPLETED") {
        const order = await this.getOrder(orderId);
        if (order) {
          await this.updateDemoBalance(order);
        }
      }
    } catch (error) {
      console.error("Error updating order status:", error);
    }
  }

  private async updateDemoBalance(order: OrderResult): Promise<void> {
    try {
      const response = await fetch("/api/bank", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userAddress: order.userAddress,
          amountToAdd: order.tokenReceivedAmount,
          tokenReceived: order.tokenReceived,
          tokenSentAmount: order.tokenSentAmount,
          tokenSent: order.tokenSent,
        }),
      });

      if (!response.ok) {
        console.error("Failed to update demo balance");
      }
    } catch (error) {
      console.error("Error updating demo balance:", error);
    }
  }

  private mapStatusToApi(status: OrderStatus): string {
    switch (status) {
      case "OPEN":
        return "OPEN";
      case "FILLING":
        return "FILLING";
      case "TAKEN":
        return "FILLING"; // Map TAKEN to FILLING for demo
      case "COMPLETED":
        return "COMPLETED";
      case "CANCELLED":
        return "CANCELLED";
      case "EXPIRED":
        return "EXPIRED";
      default:
        return "OPEN";
    }
  }

  private transformApiResponse(data: Record<string, unknown>): OrderResult {
    return {
      orderId: String(data.id || ""),
      transactionHash: String(data.transactionId || generateRandomTxHash()),
      status: mapDemoStatus(String(data.status || "OPEN")),
      type: String(data.type) === "ISSUE" ? "BUY" : "SELL",
      userAddress: String(data.orderTo || ""),
      tokenSent: String(data.tokenSent || ""),
      tokenSentAddress: String(data.tokenSentAddress || ""),
      tokenSentAmount: String(data.tokenSentAmount || "0"),
      tokenReceived: String(data.tokenReceived || ""),
      tokenReceivedAddress: String(data.tokenReceivedAddress || ""),
      tokenReceivedAmount: String(data.tokenReceivedAmount || "0"),
      fee: String(data.fee || "0"),
      marketMaker: data.marketMaker ? String(data.marketMaker) : undefined,
      createdAt: data.createdAt ? String(data.createdAt) : new Date().toISOString(),
      updatedAt: data.updatedAt ? String(data.updatedAt) : new Date().toISOString(),
    };
  }
}
