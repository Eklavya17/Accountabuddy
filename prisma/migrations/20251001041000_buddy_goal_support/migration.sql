-- Add enums for buddy and goal workflows
CREATE TYPE "BuddyPairStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED');
CREATE TYPE "GoalStatus" AS ENUM ('PLANNED', 'IN_PROGRESS', 'COMPLETED', 'ARCHIVED');
CREATE TYPE "GoalRole" AS ENUM ('OWNER', 'CONTRIBUTOR');

-- Create buddy pairs table
CREATE TABLE "BuddyPair" (
    "id" TEXT NOT NULL,
    "initiatorId" TEXT NOT NULL,
    "partnerId" TEXT NOT NULL,
    "status" "BuddyPairStatus" NOT NULL DEFAULT 'PENDING',
    "establishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BuddyPair_pkey" PRIMARY KEY ("id")
);

-- Create shared goal table
CREATE TABLE "Goal" (
    "id" TEXT NOT NULL,
    "pairId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "GoalStatus" NOT NULL DEFAULT 'PLANNED',
    "dueDate" TIMESTAMP(3),
    "createdById" TEXT NOT NULL,
    "stakeId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Goal_pkey" PRIMARY KEY ("id")
);

-- Join table for goal participants
CREATE TABLE "GoalParticipant" (
    "id" TEXT NOT NULL,
    "goalId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "GoalRole" NOT NULL DEFAULT 'CONTRIBUTOR',
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GoalParticipant_pkey" PRIMARY KEY ("id")
);

-- Progress timeline for goals
CREATE TABLE "GoalUpdate" (
    "id" TEXT NOT NULL,
    "goalId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "note" TEXT NOT NULL,
    "status" "GoalStatus",
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GoalUpdate_pkey" PRIMARY KEY ("id")
);

-- Extend work sessions to link to goals
ALTER TABLE "WorkSession" ADD COLUMN "goalId" TEXT;

-- Indexes for performance and uniqueness
CREATE UNIQUE INDEX "BuddyPair_initiatorId_partnerId_key" ON "BuddyPair" ("initiatorId", "partnerId");
CREATE INDEX "BuddyPair_partnerId_idx" ON "BuddyPair" ("partnerId");
CREATE INDEX "Goal_pairId_idx" ON "Goal" ("pairId");
CREATE INDEX "Goal_createdById_idx" ON "Goal" ("createdById");
CREATE INDEX "Goal_stakeId_idx" ON "Goal" ("stakeId");
CREATE UNIQUE INDEX "GoalParticipant_goalId_userId_key" ON "GoalParticipant" ("goalId", "userId");
CREATE INDEX "GoalParticipant_userId_idx" ON "GoalParticipant" ("userId");
CREATE INDEX "GoalUpdate_goalId_idx" ON "GoalUpdate" ("goalId");
CREATE INDEX "GoalUpdate_authorId_idx" ON "GoalUpdate" ("authorId");
CREATE INDEX "WorkSession_goalId_idx" ON "WorkSession" ("goalId");

-- Foreign keys
ALTER TABLE "BuddyPair"
    ADD CONSTRAINT "BuddyPair_initiatorId_fkey" FOREIGN KEY ("initiatorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    ADD CONSTRAINT "BuddyPair_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Goal"
    ADD CONSTRAINT "Goal_pairId_fkey" FOREIGN KEY ("pairId") REFERENCES "BuddyPair"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    ADD CONSTRAINT "Goal_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    ADD CONSTRAINT "Goal_stakeId_fkey" FOREIGN KEY ("stakeId") REFERENCES "Stake"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "GoalParticipant"
    ADD CONSTRAINT "GoalParticipant_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "Goal"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT "GoalParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "GoalUpdate"
    ADD CONSTRAINT "GoalUpdate_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "Goal"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    ADD CONSTRAINT "GoalUpdate_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "WorkSession"
    ADD CONSTRAINT "WorkSession_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "Goal"("id") ON DELETE SET NULL ON UPDATE CASCADE;
