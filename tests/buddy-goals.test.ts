import { beforeEach, describe, expect, it, vi } from "vitest";
const BuddyPairStatus = {
  PENDING: "PENDING",
  ACCEPTED: "ACCEPTED",
  DECLINED: "DECLINED",
} as const;

const GoalStatus = {
  PLANNED: "PLANNED",
  IN_PROGRESS: "IN_PROGRESS",
  COMPLETED: "COMPLETED",
  ARCHIVED: "ARCHIVED",
} as const;

const GoalRole = {
  OWNER: "OWNER",
  CONTRIBUTOR: "CONTRIBUTOR",
} as const;

const GoalKind = {
  SHARED: "SHARED",
  INDIVIDUAL: "INDIVIDUAL",
} as const;


import { buddyRouter } from "@/server/api/routers/buddy";
import { goalRouter } from "@/server/api/routers/goal";
import type { Context } from "@/server/api/context";
import type { SessionWithUser } from "@/types/session";

const baseSession: SessionWithUser = {
  user: {
    id: "user-initiator",
    email: "initiator@example.com",
    name: "Initiator",
  },
  expires: new Date(Date.now() + 60_000).toISOString(),
};

type MockedContext = Pick<Context, "session" | "prisma">;

type PrismaMocks = {
  user: {
    findUnique: ReturnType<typeof vi.fn>;
  };
  buddyPair: {
    findFirst: ReturnType<typeof vi.fn>;
    findUnique: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };
  goal: {
    findMany: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    findUnique: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };
  stake: {
    findFirst: ReturnType<typeof vi.fn>;
  };
  goalUpdate: {
    create: ReturnType<typeof vi.fn>;
  };
};

const createPrismaMocks = (): PrismaMocks => ({
  user: {
    findUnique: vi.fn(),
  },
  buddyPair: {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  goal: {
    findMany: vi.fn(),
    create: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  stake: {
    findFirst: vi.fn(),
  },
  goalUpdate: {
    create: vi.fn(),
  },
});

describe("buddy goals feature", () => {
  let prisma: PrismaMocks;
  let context: MockedContext;

  beforeEach(() => {
    prisma = createPrismaMocks();
    context = {
      session: baseSession,
      prisma: prisma as unknown as Context["prisma"],
    };
  });

  it("allows a user to send a buddy invite", async () => {
    const partnerId = "user-partner";
    const buddyPairId = "pair-123";

    prisma.user.findUnique.mockResolvedValue({ id: partnerId });
    prisma.buddyPair.findFirst.mockResolvedValue(null);
    prisma.buddyPair.create.mockResolvedValue({
      id: buddyPairId,
      initiatorId: baseSession.user.id,
      partnerId,
      status: BuddyPairStatus.PENDING,
      establishedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

  const caller = buddyRouter.createCaller(context) as any;
  const result = (await caller.sendInvite({ partnerId })) as any;

    expect(result.id).toBe(buddyPairId);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: partnerId },
      select: { id: true },
    });
    expect(prisma.buddyPair.create).toHaveBeenCalledWith({
      data: {
        initiatorId: baseSession.user.id,
        partnerId,
      },
    });
  });

  it("allows a recipient to accept an invite", async () => {
    const partnerId = baseSession.user.id;
    const pairId = "pair-accept";

    prisma.buddyPair.findUnique.mockResolvedValue({
      id: pairId,
      partnerId,
      status: BuddyPairStatus.PENDING,
    });

    prisma.buddyPair.update.mockResolvedValue({
      id: pairId,
      status: BuddyPairStatus.ACCEPTED,
      establishedAt: new Date(),
    });

  const caller = buddyRouter.createCaller(context) as any;
  const result = (await caller.respondToInvite({ pairId, action: "ACCEPT" })) as any;

    expect(result.status).toBe(BuddyPairStatus.ACCEPTED);
    expect(prisma.buddyPair.update).toHaveBeenCalledWith({
      where: { id: pairId },
      data: {
        status: BuddyPairStatus.ACCEPTED,
        establishedAt: expect.any(Date),
      },
    });
  });

  it("allows partners to create a shared goal", async () => {
    const pairId = "pair-create";
    const partnerId = "user-partner";
    const goalId = "goal-123";

    prisma.buddyPair.findFirst.mockResolvedValue({
      initiatorId: baseSession.user.id,
      partnerId,
    });

    prisma.stake.findFirst.mockResolvedValue({ id: "stake-1" });

    const createdGoal = {
      id: goalId,
      pairId,
      title: "Ship onboarding",
      status: GoalStatus.PLANNED,
      dueDate: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      description: "",
      kind: GoalKind.SHARED,
      participants: [],
      updates: [],
      pair: {
        id: pairId,
        status: BuddyPairStatus.ACCEPTED,
        initiatorId: baseSession.user.id,
        partnerId,
      },
      stake: null,
    };

    prisma.goal.create.mockResolvedValue(createdGoal);

    const caller = goalRouter.createCaller(context) as any;
    const result = (await caller.createGoal({
      pairId,
      title: createdGoal.title,
      description: undefined,
      dueDate: undefined,
      stakeId: undefined,
    })) as any;

    expect(result.id).toBe(goalId);
    expect(prisma.goal.create).toHaveBeenCalledWith({
      data: {
        pairId,
        title: createdGoal.title,
        description: undefined,
        dueDate: undefined,
        createdById: baseSession.user.id,
        stakeId: undefined,
        kind: GoalKind.SHARED,
        participants: {
          create: [
            {
              userId: baseSession.user.id,
              role: GoalRole.OWNER,
              personalGoal: undefined,
              wagerAmountCents: undefined,
            },
            {
              userId: partnerId,
              role: GoalRole.CONTRIBUTOR,
              personalGoal: undefined,
              wagerAmountCents: undefined,
            },
          ],
        },
      },
      include: {
        pair: {
          select: {
            id: true,
            status: true,
            initiatorId: true,
            partnerId: true,
          },
        },
        participants: {
          include: {
            user: {
              select: { id: true, name: true, email: true },
            },
          },
        },
        stake: true,
        updates: true,
      },
    });
  });

  it("lists shared goals for the authenticated user", async () => {
    const sharedGoals = [
      {
        id: "goal-1",
        pairId: "pair-1",
        title: "Goal example",
        status: GoalStatus.IN_PROGRESS,
        dueDate: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        pair: {},
        participants: [],
        stake: null,
        updates: [],
      },
    ];

    prisma.goal.findMany.mockResolvedValue(sharedGoals);

  const caller = goalRouter.createCaller(context) as any;
  const result = (await caller.listSharedGoals()) as any;

    expect(result).toEqual(sharedGoals);
    expect(prisma.goal.findMany).toHaveBeenCalledWith({
      where: {
        participants: {
          some: { userId: baseSession.user.id },
        },
      },
      include: {
        pair: {
          select: {
            id: true,
            status: true,
            initiatorId: true,
            partnerId: true,
            initiator: {
              select: { id: true, name: true, email: true },
            },
            partner: {
              select: { id: true, name: true, email: true },
            },
          },
        },
        participants: {
          include: {
            user: {
              select: { id: true, name: true, email: true },
            },
          },
        },
        stake: true,
        updates: {
          orderBy: { recordedAt: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  });
});
