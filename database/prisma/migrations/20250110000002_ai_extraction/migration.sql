-- CreateEnum
CREATE TYPE "AIExtractionStatus" AS ENUM ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED');

CREATE TYPE "AIProviderType" AS ENUM ('OPENAI', 'ANTHROPIC', 'LOCAL', 'CUSTOM');

-- CreateTable
CREATE TABLE "skill_aliases" (
    "id" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "alias" TEXT NOT NULL,
    "normalizedAlias" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "skill_aliases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_extraction_jobs" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "inputText" TEXT NOT NULL,
    "inputTextHash" TEXT NOT NULL,
    "status" "AIExtractionStatus" NOT NULL DEFAULT 'PENDING',
    "providerType" "AIProviderType",
    "model" TEXT,
    "inputTokens" INTEGER,
    "outputTokens" INTEGER,
    "latencyMs" INTEGER,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "ai_extraction_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_extraction_results" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "skillName" TEXT NOT NULL,
    "skillSlug" TEXT,
    "matchedSkillId" TEXT,
    "isMatched" BOOLEAN NOT NULL DEFAULT false,
    "confidence" DOUBLE PRECISION NOT NULL,
    "evidenceSnippet" TEXT,
    "reasoning" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_extraction_results_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "skill_aliases_skillId_normalizedAlias_key" ON "skill_aliases"("skillId", "normalizedAlias");

-- CreateIndex
CREATE INDEX "skill_aliases_normalizedAlias_idx" ON "skill_aliases"("normalizedAlias");

-- CreateIndex
CREATE INDEX "ai_extraction_jobs_userId_idx" ON "ai_extraction_jobs"("userId");

-- CreateIndex
CREATE INDEX "ai_extraction_jobs_status_idx" ON "ai_extraction_jobs"("status");

-- CreateIndex
CREATE INDEX "ai_extraction_jobs_inputTextHash_idx" ON "ai_extraction_jobs"("inputTextHash");

-- CreateIndex
CREATE INDEX "ai_extraction_results_jobId_idx" ON "ai_extraction_results"("jobId");

-- CreateIndex
CREATE INDEX "ai_extraction_results_skillName_idx" ON "ai_extraction_results"("skillName");

-- CreateIndex
CREATE INDEX "ai_extraction_results_matchedSkillId_idx" ON "ai_extraction_results"("matchedSkillId");

-- AddForeignKey
ALTER TABLE "skill_aliases" ADD CONSTRAINT "skill_aliases_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "skills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_extraction_jobs" ADD CONSTRAINT "ai_extraction_jobs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_extraction_results" ADD CONSTRAINT "ai_extraction_results_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "ai_extraction_jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;