
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const providerId = Number(body.providerId);
    const planName = body.planName;
    const amount = Number(body.amount);

    if (
      !Number.isInteger(providerId) ||
      providerId <= 0 ||
      typeof planName !== "string" ||
      !planName.trim() ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      return NextResponse.json(
        { message: "Invalid subscription details." },
        { status: 400 }
      );
    }

    const provider = await prisma.provider.findUnique({
      where: { id: providerId },
    });

    if (!provider) {
      return NextResponse.json(
        { message: "Provider not found." },
        { status: 404 }
      );
    }

    const subscription = await prisma.subscription.create({
      data: {
        providerId,
        planName: planName.trim(),
        amount: amount.toFixed(2),
        status: "PENDING",
      },
    });

    return NextResponse.json(
      {
        message: "Subscription created. Awaiting payment.",
        subscription,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Subscription error:", error);

    return NextResponse.json(
      { message: "Unable to create subscription." },
      { status: 500 }
    );
  }
}
