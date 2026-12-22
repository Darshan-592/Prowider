
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  // Create the 3 services
  const services = [];

  for (let i = 1; i <= 3; i++) {
    const service = await prisma.service.upsert({
      where: { name: `Service ${i}` },
      update: {},
      create: { name: `Service ${i}` },
    });

    services.push(service);
  }

  // Create the 8 providers
  const providers = [];

  for (let i = 1; i <= 8; i++) {
    const provider = await prisma.provider.upsert({
      where: { email: `provider${i}@prowider.test` },
      update: {},
      create: {
        name: `Provider ${i}`,
        email: `provider${i}@prowider.test`,
        monthlyQuota: 10,
      },
    });

    providers.push(provider);
  }

  // Assign services to providers
  for (let i = 0; i < 8; i++) {
    const provider = providers[i];

    const serviceIds =
      i < 4
        ? [services[0].id, services[2].id]
        : [services[1].id, services[2].id];

    for (const serviceId of serviceIds) {
      await prisma.providerService.upsert({
        where: {
          providerId_serviceId: {
            providerId: provider.id,
            serviceId: serviceId,
          },
        },
        update: {},
        create: {
          providerId: provider.id,
          serviceId: serviceId,
        },
      });
    }
  }

  // Create rotation records for all services
  for (const service of services) {
    await prisma.allocationRotation.upsert({
      where: { serviceId: service.id },
      update: {},
      create: { serviceId: service.id },
    });
  }

  console.log("Seed completed successfully!");
  console.log("3 services created.");
  console.log("8 providers created.");
  console.log("Provider-service mappings created.");
  console.log("3 rotation records created.");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
