import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../lib/db";
import { OrderStatus, OrderType, Prisma } from "@prisma/client";
import { SupportedTokens, SupportedSetTokens } from "../../../constants/tokens";

interface OrderInput {
  price: string;
  amount: string;
  orderTo: string;
  type: OrderType;
  marketMaker: string;
  fee: string;
  tokenSent: string;
  tokenSentAddress: string;
  tokenSentAmount: string;
  tokenReceived: string;
  tokenReceivedAddress: string;
  tokenReceivedAmount: string;
}

const validateOrderInput = (body: OrderInput) => {
  const errors: string[] = [];

  const requiredFields: (keyof OrderInput)[] = [
    "price",
    "amount",
    "orderTo",
    "type",
    "marketMaker",
    "fee",
    "tokenSent",
    "tokenSentAddress",
    "tokenSentAmount",
    "tokenReceived",
    "tokenReceivedAddress",
    "tokenReceivedAmount",
  ];

  requiredFields.forEach((field) => {
    if (!body[field]) {
      errors.push(`${field} is required`);
    }
  });

  if (body.type && !["ISSUE", "REDEEM"].includes(body.type)) {
    errors.push("Invalid order type");
  }

  if (body.type === "ISSUE") {
    if (body.tokenSent !== SupportedTokens.usdc) {
      errors.push("Issue orders must send USDC");
    }
    if (!Object.values(SupportedSetTokens).includes(body.tokenReceived as SupportedSetTokens)) {
      errors.push("Issue orders must receive a supported set token");
    }
  } else if (body.type === "REDEEM") {
    if (!Object.values(SupportedSetTokens).includes(body.tokenSent as SupportedSetTokens)) {
      errors.push("Redeem orders must send a supported set token");
    }
    if (body.tokenReceived !== SupportedTokens.usdc) {
      errors.push("Redeem orders must receive USDC");
    }
  }

  try {
    const sentAmount = new Prisma.Decimal(body.tokenSentAmount);
    const receivedAmount = new Prisma.Decimal(body.tokenReceivedAmount);
    if (sentAmount.lte(0) || receivedAmount.lte(0)) {
      errors.push("Amounts must be greater than 0");
    }
  } catch (error) {
    errors.push("Invalid amount format, reason: " + error);
  }

  return errors;
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log("Received order request:", body);

    const validationErrors = validateOrderInput(body);
    if (validationErrors.length > 0) {
      console.error("Validation errors:", validationErrors);
      return NextResponse.json(
        {
          error: "Validation failed",
          details: validationErrors,
        },
        { status: 400 },
      );
    }

    const {
      price,
      amount,
      orderTo,
      type,
      marketMaker,
      fee,
      tokenSent,
      tokenSentAddress,
      tokenSentAmount,
      tokenReceived,
      tokenReceivedAddress,
      tokenReceivedAmount,
    } = body;

    // Generate a mock transaction ID for demo
    const transactionId = "0x" + Math.random().toString(16).slice(2);

    try {
      const order = await prisma.order.create({
        data: {
          status: OrderStatus.OPEN,
          price: new Prisma.Decimal(price),
          amount: new Prisma.Decimal(amount),
          date: new Date(),
          orderTo,
          transactionId,
          type: type as OrderType,
          marketMaker,
          fee: new Prisma.Decimal(fee),
          tokenSent,
          tokenSentAddress,
          tokenSentAmount: new Prisma.Decimal(tokenSentAmount),
          tokenReceived,
          tokenReceivedAddress,
          tokenReceivedAmount: new Prisma.Decimal(tokenReceivedAmount),
        },
      });

      return NextResponse.json(order);
    } catch (dbError) {
      console.error("Database error:", dbError);
      return NextResponse.json(
        {
          error: "Database error",
          details: [dbError instanceof Error ? dbError.message : "Unknown database error"],
        },
        { status: 500 },
      );
    }
  } catch (error) {
    console.error("Error creating order:", error);
    return NextResponse.json(
      {
        error: "Failed to create order",
        details: [error instanceof Error ? error.message : "Unknown error"],
      },
      { status: 500 },
    );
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
