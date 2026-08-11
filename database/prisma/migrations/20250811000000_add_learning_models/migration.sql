-- CreateEnum
CREATE TYPE "LearningResourceType" AS ENUM ('COURSE', 'BOOK', 'VIDEO', 'DOCUMENTATION', 'ARTICLE', 'PROJECT', 'TUTORIAL');

-- CreateEnum
CREATE TYPE "ResourceDifficulty" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT');

-- CreateEnum
CREATE TYPE "LearningPlanStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'ARCHIVED', 'PAUSED');

-- CreateTable
CREATE TABLE "learning_resources" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "url" TEXT NOT NULL,
    "provider" TEXT,
    "type" "LearningResourceType" NOT NULL,
    "skillId" TEXT NOT NULL,
    "difficulty" "ResourceDifficulty" DEFAULT 'BEGINNER',
    "language" TEXT DEFAULT 'en',
    "durationMinutes" INTEGER,
    "rating" DOUBLE PRECISION,
    "qualityScore" DOUBLE PRECISION,
    "verifiedSource" BOOLEAN NOT NULL DEFAULT false,
    "lastCheckedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "learning_resources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_plans" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "targetSkillId" TEXT NOT NULL,
    "status" "LearningPlanStatus" NOT NULL DEFAULT 'ACTIVE',
    "currentMilestone" INTEGER NOT NULL DEFAULT 0,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "learning_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "learning_milestones" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "targetProficiency" "ProficiencyLevel" NOT NULL DEFAULT 'BEGINNER',
    "status" "LearningPlanStatus" NOT NULL DEFAULT 'ACTIVE',
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "learning_milestones_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "learning_resources_skillId_idx" ON "learning_resources"("skillId");

-- CreateIndex
CREATE INDEX "learning_resources_type_idx" ON "learning_resources"("type");

-- CreateIndex
CREATE INDEX "learning_resources_difficulty_idx" ON "learning_resources"("difficulty");

-- CreateIndex
CREATE INDEX "learning_resources_verifiedSource_idx" ON "learning_resources"("verifiedSource");

-- CreateIndex
CREATE INDEX "learning_plans_userId_idx" ON "learning_plans"("userId");

-- CreateIndex
CREATE INDEX "learning_plans_targetSkillId_idx" ON "learning_plans"("targetSkillId");

-- CreateIndex
CREATE INDEX "learning_plans_status_idx" ON "learning_plans"("status");

-- CreateIndex
CREATE UNIQUE INDEX "learning_milestones_planId_order_key" ON "learning_milestones"("planId", "order");

-- CreateIndex
CREATE INDEX "learning_milestones_planId_idx" ON "learning_milestones"("planId");

-- CreateIndex
CREATE INDEX "learning_milestones_skillId_idx" ON "learning_milestones"("skillId");

-- AddForeignKey
ALTER TABLE "learning_resources" ADD CONSTRAINT "learning_resources_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "skills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_plans" ADD CONSTRAINT "learning_plans_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_plans" ADD CONSTRAINT "learning_plans_targetSkillId_fkey" FOREIGN KEY ("targetSkillId") REFERENCES "skills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_milestones" ADD CONSTRAINT "learning_milestones_planId_fkey" FOREIGN KEY ("planId") REFERENCES "learning_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "learning_milestones" ADD CONSTRAINT "learning_milestones_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "skills"("id") ON DELETE CASCADE ON UPDATE CASCADE;