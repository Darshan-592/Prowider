
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { allocateLead } from "@/lib/allocation";
import { Prisma } from "@prisma/client";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      customerName,
      mobile,
      city,
      serviceId,
      description,
    } = body;

    if (
      typeof customerName !== "string" ||
      !customerName.trim() ||
      typeof mobile !== "string" ||
      typeof city !== "string" ||
      !city.trim() ||
      typeof description !== "string" ||
      !description.trim() ||
      !Number.isInteger(Number(serviceId)) ||
      Number(serviceId) <= 0
    ) {
      return NextResponse.json(
        { message: "Please provide all required fields correctly." },
        { status: 400 }
      );
    }

    const normalizedMobile = mobile.trim().replace(/[\s()-]/g, "");

    if (!/^\+?[0-9]{10,15}$/.test(normalizedMobile)) {
      return NextResponse.json(
        { message: "Please enter a valid mobile number." },
        { status: 400 }
      );
    }

    const service = await prisma.service.findFirst({
      where: {
        id: Number(serviceId),
        isActive: true,
      },
    });

    if (!service) {
      return NextResponse.json(
        { message: "Invalid or inactive service." },
        { status: 404 }
      );
    }

    const lead = await prisma.lead.create({
      data: {
        customerName: customerName.trim(),
        mobile: normalizedMobile,
        city: city.trim(),
        description: description.trim(),
        serviceId: Number(serviceId),
        status: "PENDING",
      },
    });

    let allocation;

    try {
      allocation = await allocateLead(lead.id);
    } catch (allocationError) {
      console.error("Allocation error:", allocationError);

      const errorMessage =
        allocationError instanceof Error
          ? allocationError.message
          : String(allocationError);

      await prisma.lead.update({
        where: { id: lead.id },
        data: {
          status: "PENDING",
          pendingReason: errorMessage,
        },
      });

      allocation = {
        success: false,
        message: errorMessage,
        providerIds: [],
      };
    }

    const updatedLead = await prisma.lead.findUnique({
      where: { id: lead.id },
      include: {
        assignments: true,
      },
    });

    return NextResponse.json(
      {
        message: "Lead submitted successfully.",
        allocation,
        lead: updatedLead,
      },
      { status: 201 }
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        {
          message:
            "A lead with this mobile number and service already exists.",
        },
        { status: 409 }
      );
    }

    console.error("Lead submission error:", error);

    return NextResponse.json(
      { message: "Internal server error." },
      { status: 500 }
    );
  }
}
