-- Create new enum for goal kind
CREATE TYPE "GoalKind" AS ENUM ('SHARED', 'INDIVIDUAL');

-- Add column to Goal
ALTER TABLE "Goal"
  ADD COLUMN "kind" "GoalKind" NOT NULL DEFAULT 'SHARED';

-- Add personal goal + wager columns to GoalParticipant
ALTER TABLE "GoalParticipant"
  ADD COLUMN "personalGoal" TEXT,
  ADD COLUMN "wagerAmountCents" INTEGER;
