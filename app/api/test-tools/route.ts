
import { NextRequest, NextResponse } from "next/server";
import { createHmac, randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import { allocateLead } from "@/lib/allocation";

function getCurrentMonth() {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((p) => p.type === "year")!.value;
  const month = parts.find((p) => p.type === "month")!.value;

  return `${year}-${month}`;
}

function isAuthorized(request: NextRequest) {
  const password = process.env.TEST_TOOLS_PASSWORD;

  return Boolean(
    password &&
    request.headers.get("x-test-tools-password") === password
  );
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json(
      { message: "Unauthorized access." },
      { status: 401 }
    );
  }

  try {
    const month = getCurrentMonth();

    const providers = await prisma.provider.findMany({
      orderBy: { id: "asc" },
      include: {
        services: {
          include: { service: true },
        },
        monthlyQuotas: {
          where: { month },
        },
      },
    });

    const pendingLeads = await prisma.lead.findMany({
      where: { status: "PENDING" },
      include: { service: true },
      orderBy: { createdAt: "desc" },
    });

    const notificationCounts = {
      pending: await prisma.notificationLog.count({
        where: { status: "PENDING" },
      }),
      failed: await prisma.notificationLog.count({
        where: { status: "FAILED" },
      }),
      sent: await prisma.notificationLog.count({
        where: { status: "SENT" },
      }),
    };

    return NextResponse.json({
      month,
      providers: providers.map((provider) => {
        const assignedCount =
          provider.monthlyQuotas[0]?.assignedCount ?? 0;

        return {
          id: provider.id,
          name: provider.name,
          active: provider.isActive,
          monthlyQuota: provider.monthlyQuota,
          assignedCount,
          remainingQuota: Math.max(
            0,
            provider.monthlyQuota - assignedCount
          ),
          services: provider.services.map(
            (item) => item.service.name
          ),
        };
      }),
      pendingLeads,
      notificationCounts,
    });
  } catch (error) {
    console.error("Test tools GET error:", error);

    return NextResponse.json(
      { message: "Unable to load test tools data." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json(
      { message: "Unauthorized access." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const action = body.action;

    if (action === "generate") {
      const count = Number(body.count);

      if (![1, 10, 20].includes(count)) {
        return NextResponse.json(
          { message: "Choose 1, 10, or 20 leads." },
          { status: 400 }
        );
      }

      // Process leads sequentially to avoid exhausting
      // the database connection pool.
      const results = [];

      for (let index = 0; index < count; index++) {
        const serviceId = (index % 3) + 1;

        const mobile =
          "9" +
          Date.now().toString().slice(-9) +
          String(index).padStart(2, "0");

        try {
          const lead = await prisma.lead.create({
            data: {
              customerName: `Test Customer ${index + 1}`,
              mobile,
              city: "Bengaluru",
              description: "Test lead generated from test tools.",
              serviceId,
            },
          });

          const allocation = await allocateLead(lead.id);

          results.push({
            leadId: lead.id,
            success: allocation.success,
            message: allocation.message,
            providerIds: allocation.providerIds,
          });
        } catch (error) {
          console.error("Test lead generation error:", error);

          results.push({
            success: false,
            message:
              error instanceof Error
                ? error.message
                : "Lead generation failed.",
          });
        }
      }

      return NextResponse.json({
        message: "Lead generation test completed.",
        requested: count,
        successful: results.filter((item) => item.success).length,
        failed: results.filter((item) => !item.success).length,
        results,
      });
    }

    if (action === "retry-allocations") {
      const pendingLeads = await prisma.lead.findMany({
        where: { status: "PENDING" },
        select: { id: true },
        orderBy: { id: "asc" },
      });

      const results = [];

      for (const lead of pendingLeads) {
        try {
          const result = await allocateLead(lead.id);

          results.push({
            leadId: lead.id,
            ...result,
          });
        } catch (error) {
          results.push({
            leadId: lead.id,
            success: false,
            message:
              error instanceof Error
                ? error.message
                : "Allocation retry failed.",
          });
        }
      }

      return NextResponse.json({
        message: "Allocation retry completed.",
        totalProcessed: results.length,
        results,
      });
    }

    if (action === "simulate-notification-failure") {
      const result = await prisma.notificationLog.updateMany({
        where: { status: "PENDING" },
        data: {
          status: "FAILED",
          attemptCount: { increment: 1 },
          lastError: "Simulated notification delivery failure.",
        },
      });

      return NextResponse.json({
        message: "Notification failures simulated.",
        affected: result.count,
      });
    }

    if (action === "retry-notifications") {
      const result = await prisma.notificationLog.updateMany({
        where: { status: "FAILED" },
        data: {
          status: "SENT",
          attemptCount: { increment: 1 },
          lastError: null,
          sentAt: new Date(),
        },
      });

      return NextResponse.json({
        message: "Simulated notification retry completed.",
        retried: result.count,
        note: "Delivery is simulated; no real email or SMS was sent.",
      });
    }

    // Payment webhook simulation
    if (action === "simulate-webhook") {
      const scenario = body.scenario;

      if (
        !["success", "failed", "duplicate", "invalid"].includes(
          scenario
        )
      ) {
        return NextResponse.json(
          { message: "Invalid webhook scenario." },
          { status: 400 }
        );
      }

      const secret = process.env.PAYMENT_WEBHOOK_SECRET;

      if (!secret) {
        return NextResponse.json(
          { message: "Payment webhook secret is not configured." },
          { status: 500 }
        );
      }

      const providerId = 3;
      const subscription = await prisma.subscription.create({
        data: {
          providerId,
          planName: "Test Webhook",
          amount: 1,
          status: "PENDING",
        },
      });

      const externalEventId = `test_${randomUUID()}`;

      const eventType =
        scenario === "failed"
          ? "payment.failed"
          : "payment.success";

      const payload = {
        externalEventId,
        providerId,
        subscriptionId: subscription.id,
        eventType,
      };

      const rawBody = JSON.stringify(payload);

      const validSignature = createHmac("sha256", secret)
        .update(rawBody)
        .digest("hex");

      const signature =
        scenario === "invalid"
          ? "a".repeat(64)
          : validSignature;

      const webhookUrl = new URL(
        "/api/webhook/payment-success",
        request.url
      );

      async function sendWebhook() {
        const response = await fetch(webhookUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-payment-signature": `sha256=${signature}`,
          },
          body: rawBody,
          cache: "no-store",
        });

        const responseData = await response.json();

        return {
          httpStatus: response.status,
          data: responseData,
        };
      }

      const firstAttempt = await sendWebhook();

      let secondAttempt = null;

      if (scenario === "duplicate") {
        secondAttempt = await sendWebhook();
      }

      return NextResponse.json({
        message: `Webhook ${scenario} simulation completed.`,
        scenario,
        providerId,
        subscriptionId: subscription.id,
        firstAttempt,
        secondAttempt,
      });
    }

    return NextResponse.json(
      { message: "Unknown test action." },
      { status: 400 }
    );
  } catch (error) {
    console.error("Test tools POST error:", error);

    return NextResponse.json(
      {
        message: "Test operation failed.",
        error:
          error instanceof Error
            ? error.message
            : "Unknown error.",
      },
      { status: 500 }
    );
  }
}
