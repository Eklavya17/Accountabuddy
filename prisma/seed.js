const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcrypt");

const prisma = new PrismaClient();

/**
 * Upserts a demo user and replaces their stake with the provided data.
 * @param {object} user - The user fixture describing email, name, and stake details.
 * @param {string} passwordHash - Precomputed hash reused across seed users.
 * @returns {Promise<{ user: import("@prisma/client").User; stake: import("@prisma/client").Stake }>} - The created user and stake records.
 */
async function upsertUserWithStake(user, passwordHash) {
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

  const stake = await prisma.stake.create({
    data: {
      userId: createdUser.id,
      goal: user.stake.goal,
      amountCents: user.stake.amountCents,
      plannedDurationMinutes: user.stake.plannedDurationMinutes,
    },
  });

  return { user: createdUser, stake };
}

/**
 * Seeds the database with demo users, stakes, a buddy pair, and a shared goal.
 */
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

  const seededUsers = [];
  for (const user of users) {
    const record = await upsertUserWithStake(user, passwordHash);
    seededUsers.push(record);
  }

  const [alice, bob] = seededUsers;

  const establishedAt = new Date();
  const buddyPair = await prisma.buddyPair.upsert({
    where: {
      initiatorId_partnerId: {
        initiatorId: alice.user.id,
        partnerId: bob.user.id,
      },
    },
    update: {
      status: "ACCEPTED",
      establishedAt,
    },
    create: {
      initiatorId: alice.user.id,
      partnerId: bob.user.id,
      status: "ACCEPTED",
      establishedAt,
    },
  });

  await prisma.goal.deleteMany({ where: { pairId: buddyPair.id } });

  await prisma.goal.create({
    data: {
      pairId: buddyPair.id,
      title: "Polish onboarding experience",
      description: "Refine UI copy, record a walkthrough, and review analytics dashboards.",
      status: "IN_PROGRESS",
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
      createdById: alice.user.id,
      stake: {
        connect: { id: alice.stake.id },
      },
      participants: {
        create: [
          {
            userId: alice.user.id,
            role: "OWNER",
          },
          {
            userId: bob.user.id,
            role: "CONTRIBUTOR",
          },
        ],
      },
      updates: {
        create: [
          {
            authorId: alice.user.id,
            note: "Outlined the tutorial script and identified UI polish checklist.",
            status: "IN_PROGRESS",
          },
          {
            authorId: bob.user.id,
            note: "Set up analytics dashboard templates and drafted follow-up questions.",
            status: "IN_PROGRESS",
          },
        ],
      },
    },
  });
}

/**
 * Ensures the Prisma client disconnects cleanly after seeding completes.
 */
async function gracefullyDisconnect() {
  await prisma.$disconnect();
}

/**
 * Logs seed failures, disconnects Prisma, and exits with a non-zero status.
 * @param {unknown} error - The error encountered during seeding.
 */
async function handleSeedError(error) {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
}

main().then(gracefullyDisconnect).catch(handleSeedError);
