
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

function getCurrentMonth(): string {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year")!.value;
  const month = parts.find((part) => part.type === "month")!.value;

  return `${year}-${month}`;
}

const allocationRules: Record<
  number,
  { mandatory: number[]; candidates: number[] }
> = {
  1: { mandatory: [1], candidates: [2, 3, 4] },
  2: { mandatory: [5], candidates: [6, 7, 8] },
  3: { mandatory: [1, 4], candidates: [2, 3, 5, 6, 7, 8] },
};

async function allocateInsideTransaction(
  tx: Prisma.TransactionClient,
  leadId: number
) {
  const lead = await tx.lead.findUnique({
    where: { id: leadId },
  });

  if (!lead) {
    throw new Error("Lead not found.");
  }

  const existingAssignments = await tx.leadAssignment.findMany({
    where: { leadId },
  });

  if (existingAssignments.length === 3) {
    await tx.lead.update({
      where: { id: leadId },
      data: { status: "ALLOCATED", pendingReason: null },
    });

    return {
      success: true,
      message: "Lead is already allocated.",
      providerIds: existingAssignments.map((item) => item.providerId),
    };
  }

  if (existingAssignments.length > 0) {
    throw new Error("Unexpected partial allocation found.");
  }

  const rule = allocationRules[lead.serviceId];

  if (!rule) {
    throw new Error("No allocation rule exists for this service.");
  }

  const month = getCurrentMonth();

  const mappings = await tx.providerService.findMany({
    where: { serviceId: lead.serviceId },
    include: { provider: true },
    orderBy: { providerId: "asc" },
  });

  const providerMap = new Map(
    mappings.map((mapping) => [
      mapping.providerId,
      mapping.provider,
    ])
  );

  async function hasAvailableQuota(providerId: number) {
    const provider = providerMap.get(providerId);

    if (!provider || !provider.isActive) {
      return false;
    }

    const quota = await tx.providerMonthlyQuota.upsert({
      where: {
        providerId_month: {
          providerId,
          month,
        },
      },
      update: {},
      create: {
        providerId,
        month,
        assignedCount: 0,
      },
    });

    return quota.assignedCount < provider.monthlyQuota;
  }

  const selectedProviderIds: number[] = [];

  for (const providerId of rule.mandatory) {
    if (!(await hasAvailableQuota(providerId))) {
      const reason =
        `Mandatory Provider ${providerId} is inactive, ` +
        "unavailable, or has exhausted the monthly quota.";

      await tx.lead.update({
        where: { id: leadId },
        data: {
          status: "PENDING",
          pendingReason: reason,
        },
      });

      return {
        success: false,
        message: reason,
        providerIds: [],
      };
    }

    selectedProviderIds.push(providerId);
  }

  const rotation = await tx.allocationRotation.upsert({
    where: { serviceId: lead.serviceId },
    update: {},
    create: { serviceId: lead.serviceId },
  });

  const candidatePool = rule.candidates.filter(
    (id) => providerMap.has(id)
  );

  if (candidatePool.length < 3 - rule.mandatory.length) {
    throw new Error("Insufficient providers mapped to this service.");
  }

  const requiredCandidates = 3 - rule.mandatory.length;
  let selectedCandidates = 0;
  let lastCheckedIndex = rotation.nextIndex % candidatePool.length;

  for (let offset = 0; offset < candidatePool.length; offset++) {
    const index =
      (rotation.nextIndex + offset) % candidatePool.length;

    const providerId = candidatePool[index];

    lastCheckedIndex = index;

    if (await hasAvailableQuota(providerId)) {
      selectedProviderIds.push(providerId);
      selectedCandidates++;

      if (selectedCandidates === requiredCandidates) {
        break;
      }
    }
  }

  if (selectedCandidates < requiredCandidates) {
    const reason =
      "Not enough active providers with available monthly quota.";

    await tx.lead.update({
      where: { id: leadId },
      data: {
        status: "PENDING",
        pendingReason: reason,
      },
    });

    return {
      success: false,
      message: reason,
      providerIds: [],
    };
  }

  for (const providerId of selectedProviderIds) {
    await tx.leadAssignment.create({
      data: {
        leadId,
        providerId,
        notification: {
          create: {
            status: "PENDING",
          },
        },
      },
    });
  }

  for (const providerId of selectedProviderIds) {
    await tx.providerMonthlyQuota.update({
      where: {
        providerId_month: {
          providerId,
          month,
        },
      },
      data: {
        assignedCount: { increment: 1 },
      },
    });
  }

  await tx.allocationRotation.update({
    where: { serviceId: lead.serviceId },
    data: {
      nextIndex: (lastCheckedIndex + 1) % candidatePool.length,
    },
  });

  await tx.lead.update({
    where: { id: leadId },
    data: {
      status: "ALLOCATED",
      pendingReason: null,
    },
  });

  return {
    success: true,
    message: "Lead allocated successfully.",
    providerIds: selectedProviderIds,
  };
}

export async function allocateLead(leadId: number) {
  return prisma.$transaction(
    async (tx) => {
      await tx.$queryRaw`
        SELECT true AS locked
        FROM (SELECT pg_advisory_xact_lock(20261222)) AS lock_result
      `;

      return allocateInsideTransaction(tx, leadId);
    },
    {
      maxWait: 10000,
      timeout: 15000,
    }
  );
}
