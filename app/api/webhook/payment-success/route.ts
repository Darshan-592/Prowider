
import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const secret = process.env.PAYMENT_WEBHOOK_SECRET;

    if (!secret) {
      return NextResponse.json(
        { message: "Webhook secret is not configured." },
        { status: 500 }
      );
    }

    const signature = request.headers
      .get("x-payment-signature")
      ?.replace(/^sha256=/, "");

    let signatureValid = false;

    if (signature && /^[a-fA-F0-9]{64}$/.test(signature)) {
      const expected = createHmac("sha256", secret)
        .update(rawBody)
        .digest("hex");

      signatureValid = timingSafeEqual(
        Buffer.from(signature, "hex"),
        Buffer.from(expected, "hex")
      );
    }

    const body = JSON.parse(rawBody);

    const externalEventId = body.externalEventId;
    const providerId = Number(body.providerId);
    const subscriptionId = Number(body.subscriptionId);
    const eventType = body.eventType;

    if (
      typeof externalEventId !== "string" ||
      !externalEventId.trim() ||
      !Number.isInteger(providerId) ||
      providerId <= 0 ||
      !Number.isInteger(subscriptionId) ||
      subscriptionId <= 0 ||
      !["payment.success", "payment.failed"].includes(eventType)
    ) {
      return NextResponse.json(
        { message: "Invalid webhook data." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const event = await tx.paymentEvent.create({
        data: {
          providerId,
          subscriptionId,
          externalEventId,
          eventType,
          status: signatureValid ? "RECEIVED" : "INVALID",
          signatureValid,
          payload: body,
          processedAt: new Date(),
        },
      });

      if (!signatureValid) {
        return {
          success: false,
          message: "Invalid payment signature. Subscription not activated.",
        };
      }

      const subscription = await tx.subscription.findFirst({
        where: { id: subscriptionId, providerId },
      });

      if (!subscription) {
        throw new Error("Subscription not found for this provider.");
      }

      if (subscription.status !== "PENDING") {
        await tx.paymentEvent.update({
          where: { id: event.id },
          data: { status: "INVALID" },
        });

        return {
          success: false,
          message: "Subscription is not pending. No status changes made.",
        };
      }

      if (eventType === "payment.success") {
        const now = new Date();
        const expiresAt = new Date(now);
        expiresAt.setDate(expiresAt.getDate() + 30);

        await tx.subscription.update({
          where: { id: subscriptionId },
          data: {
            status: "ACTIVE",
            startedAt: now,
            expiresAt,
          },
        });

        await tx.paymentEvent.update({
          where: { id: event.id },
          data: { status: "SUCCESS" },
        });

        return {
          success: true,
          message: "Payment successful. Subscription activated.",
        };
      }

      await tx.subscription.update({
        where: { id: subscriptionId },
        data: { status: "FAILED" },
      });

      await tx.paymentEvent.update({
        where: { id: event.id },
        data: { status: "FAILED" },
      });

      return {
        success: true,
        message: "Payment failed. Subscription marked as failed.",
      };
    });

    return NextResponse.json(result);
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json({
        success: true,
        duplicate: true,
        message: "This payment event was already processed.",
      });
    }

    console.error(
      "Payment webhook error:",
      error instanceof Error ? error.stack : error
    );

    return NextResponse.json(
      {
        message: "Webhook failed.",
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
