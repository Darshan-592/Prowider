
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";


export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const search = (params.get("search") ?? "").trim();
    const service = Number(params.get("service"));
    const rawPage = Number(params.get("page") ?? "1");
    const page = Number.isSafeInteger(rawPage) && rawPage > 0
      ? Math.min(rawPage, 1000000)
      : 1;

    const parts = new Intl.DateTimeFormat("en", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
    }).formatToParts(new Date());

    const month = `${parts.find(p => p.type === "year")!.value}-${parts.find(p => p.type === "month")!.value}`;

    const where: Prisma.LeadWhereInput = {};
    if ([1, 2, 3].includes(service)) where.serviceId = service;
    if (search) {
      where.OR = [
        { customerName: { contains: search, mode: "insensitive" } },
        { mobile: { contains: search } },
        { city: { contains: search, mode: "insensitive" } },
      ];
    }

    const [providers, leads, total] = await prisma.$transaction([
      prisma.provider.findMany({
        orderBy: { id: "asc" },
        include: {
          services: { include: { service: true } },
          monthlyQuotas: { where: { month } },
          _count: { select: { assignments: true } },
        },
      }),
      prisma.lead.findMany({
        where,
        include: { service: true },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * 10,
        take: 10,
      }),
      prisma.lead.count({ where }),
    ]);

    return NextResponse.json({
      month,
      total,
      providers: providers.map(p => ({
        id: p.id,
        name: p.name,
        monthlyQuota: p.monthlyQuota,
        assignedCount: p.monthlyQuotas[0]?.assignedCount ?? 0,
        totalLeads: p._count.assignments,
        services: p.services.map(s => s.service.name),
      })),
      leads: leads.map(l => ({
        id: l.id,
        customerName: l.customerName,
        mobile: l.mobile,
        city: l.city,
        description: l.description,
        service: l.service.name,
        createdAt: l.createdAt,
        status: l.status,
      })),
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return NextResponse.json(
      { message: "Unable to load dashboard." },
      { status: 500 }
    );
  }
}
