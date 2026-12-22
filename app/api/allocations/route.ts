
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { allocateLead } from "@/lib/allocation";

export async function POST() {
  try {
    const pendingLeads = await prisma.lead.findMany({
      where: { status: "PENDING" },
      select: { id: true },
      orderBy: { id: "asc" },
    });

    const results = [];

    for (const lead of pendingLeads) {
      try {
        const allocation = await allocateLead(lead.id);

        results.push({
          leadId: lead.id,
          ...allocation,
        });
      } catch (error) {
        console.error(`Retry failed for lead ${lead.id}:`, error);

        results.push({
          leadId: lead.id,
          success: false,
          message: "Allocation retry failed.",
        });
      }
    }

    return NextResponse.json({
      message: "Pending allocation retry completed.",
      totalProcessed: results.length,
      results,
    });
  } catch (error) {
    console.error("Retry API error:", error);

    return NextResponse.json(
      { message: "Unable to retry pending allocations." },
      { status: 500 }
    );
  }
}
