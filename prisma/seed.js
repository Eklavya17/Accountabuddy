const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcrypt");

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password123", 12);

  const users = [
    {
      email: "alice@example.com",
      name: "Alice Accountability",
      stake: {
        goal: "Finish design draft",
        amountCents: 5000,
        plannedDurationMinutes: 120,
      },
    },
    {
      email: "bob@example.com",
      name: "Bob Builder",
      stake: {
        goal: "Ship MVP checklist",
        amountCents: 7500,
        plannedDurationMinutes: 180,
      },
    },
  ];

  for (const user of users) {
    const createdUser = await prisma.user.upsert({
      where: { email: user.email },
      update: {},
      create: {
        email: user.email,
        name: user.name,
        passwordHash,
      },
    });

    await prisma.stake.deleteMany({ where: { userId: createdUser.id } });

    await prisma.stake.create({
      data: {
        userId: createdUser.id,
        goal: user.stake.goal,
        amountCents: user.stake.amountCents,
        plannedDurationMinutes: user.stake.plannedDurationMinutes,
      },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
