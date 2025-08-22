import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../lib/db";
import { OrderStatus, OrderType, Prisma } from "@prisma/client";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      price,
      amount,
      orderTo,
      type,
      marketMaker,
      fee,
      amountReceived,
      tokenSent,
      tokenSentAddress,
      tokenSentAmount,
    } = body;

    // Generate a mock transaction ID for demo
    const transactionId = "0x" + Math.random().toString(16).slice(2);

    const order = await prisma.order.create({
      data: {
        status: "OPEN" as OrderStatus,
        price: new Prisma.Decimal(price.toString()),
        amount: new Prisma.Decimal(amount.toString()),
        date: new Date(),
        orderTo,
        transactionId,
        type: type as OrderType,
        marketMaker,
        fee: new Prisma.Decimal(fee.toString()),
        amountReceived: new Prisma.Decimal(amountReceived.toString()),
        tokenSent,
        tokenSentAddress,
        tokenSentAmount: new Prisma.Decimal(tokenSentAmount.toString()),
      },
    });

    return NextResponse.json(order);
  } catch (error) {
    console.error("Error creating order:", error);
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get("id");

    if (orderId) {
      const order = await prisma.order.findUnique({
        where: { id: orderId },
      });

      if (!order) {
        return NextResponse.json({ error: "Order not found" }, { status: 404 });
      }

      return NextResponse.json(order);
    }

    // Return all orders if no ID specified
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(orders);
  } catch (error) {
    console.error("Error fetching orders:", error);
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}
