import { BigInt } from "@graphprotocol/graph-ts";
import { Order, ProtocolStats } from "../generated/schema";
import {
  OrderCreated,
  OrderCancelled,
  OrderTaken,
  OrderFilled,
  OrderStatusUpdated,
} from "../generated/Settler/Settler";

const PROTOCOL_STATS_ID = "1";

function getOrCreateProtocolStats(): ProtocolStats {
  let stats = ProtocolStats.load(PROTOCOL_STATS_ID);

  if (stats == null) {
    stats = new ProtocolStats(PROTOCOL_STATS_ID);
    stats.totalOrders = BigInt.fromI32(0);
    stats.openOrders = BigInt.fromI32(0);
    stats.completedOrders = BigInt.fromI32(0);
    stats.cancelledOrders = BigInt.fromI32(0);
    stats.expiredOrders = BigInt.fromI32(0);
    stats.save();
  }

  return stats;
}

export function handleOrderCreated(event: OrderCreated): void {
  const orderId = event.params.orderId.toString();
  const order = new Order(orderId);

  order.orderId = event.params.orderId;
  order.user = event.params.user;
  order.nonce = event.params.nonce;
  order.status = "OPEN";
  order.expectedAmount = event.params.expectedAmount;
  order.deposit = event.params.amount;
  order.openDeadline = event.params.openDeadline;
  order.fillDeadline = event.params.fillDeadline;
  order.orderType = event.params.orderType;
  order.maxSlippage = event.params.maxSlippage;

  order.transactionHash = event.transaction.hash;
  order.blockNumber = event.block.number;
  order.blockTimestamp = event.block.timestamp;
  order.createdAt = event.block.timestamp;
  order.updatedAt = event.block.timestamp;

  // Note: nullable fields (marketMaker, takenAt, filledAt, cancelledAt) are null by default

  order.save();

  const stats = getOrCreateProtocolStats();
  stats.totalOrders = stats.totalOrders.plus(BigInt.fromI32(1));
  stats.openOrders = stats.openOrders.plus(BigInt.fromI32(1));
  stats.save();
}

export function handleOrderCancelled(event: OrderCancelled): void {
  const orderId = event.params.orderId.toString();
  const order = Order.load(orderId);

  if (order != null) {
    const wasOpen = order.status == "OPEN";

    order.status = "CANCELLED";
    order.updatedAt = event.block.timestamp;
    order.cancelledAt = event.block.timestamp;
    order.save();

    const stats = getOrCreateProtocolStats();
    stats.cancelledOrders = stats.cancelledOrders.plus(BigInt.fromI32(1));
    if (wasOpen) {
      stats.openOrders = stats.openOrders.minus(BigInt.fromI32(1));
    }
    stats.save();
  }
}

export function handleOrderTaken(event: OrderTaken): void {
  const orderId = event.params.orderId.toString();
  const order = Order.load(orderId);

  if (order != null) {
    const wasOpen = order.status == "OPEN";

    order.status = "TAKEN";
    // The 'user' param in OrderTaken event is the market maker who took the order
    order.marketMaker = event.params.user;
    order.updatedAt = event.block.timestamp;
    order.takenAt = event.block.timestamp;
    order.save();

    if (wasOpen) {
      const stats = getOrCreateProtocolStats();
      stats.openOrders = stats.openOrders.minus(BigInt.fromI32(1));
      stats.save();
    }
  }
}

export function handleOrderFilled(event: OrderFilled): void {
  const orderId = event.params.orderId.toString();
  const order = Order.load(orderId);

  if (order != null) {
    order.status = "COMPLETED";
    order.marketMaker = event.params.marketMaker;
    order.updatedAt = event.block.timestamp;
    order.completedAt = event.block.timestamp;
    order.save();

    const stats = getOrCreateProtocolStats();
    stats.completedOrders = stats.completedOrders.plus(BigInt.fromI32(1));
    stats.save();
  }
}

export function handleOrderStatusUpdated(event: OrderStatusUpdated): void {
  const orderId = event.params.orderId.toString();
  const order = Order.load(orderId);

  if (order != null) {
    // The OrderStatusUpdated event is emitted when status changes to EXPIRED
    // Contract enum: OPEN=0, TAKEN=1, CANCELLED=2, COMPLETED=3, EXPIRED=4
    const statusValue = event.params.status;

    if (statusValue == 4) {
      // EXPIRED
      const wasOpen = order.status == "OPEN";
      const wasTaken = order.status == "TAKEN";

      order.status = "EXPIRED";
      order.updatedAt = event.block.timestamp;
      order.expiredAt = event.block.timestamp;
      order.save();

      const stats = getOrCreateProtocolStats();
      stats.expiredOrders = stats.expiredOrders.plus(BigInt.fromI32(1));
      if (wasOpen || wasTaken) {
        stats.openOrders = stats.openOrders.minus(BigInt.fromI32(1));
      }
      stats.save();
    }
  }
}
