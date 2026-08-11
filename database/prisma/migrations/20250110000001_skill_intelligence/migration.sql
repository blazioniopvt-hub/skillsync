-- CreateEnum
CREATE TYPE "SkillRelationshipType" AS ENUM ('PREREQUISITE', 'RELATED', 'SUBSKILL', 'SPECIALIZATION', 'COMPLEMENTARY');

-- CreateTable
CREATE TABLE "skill_relationships" (
    "id" TEXT NOT NULL,
    "sourceSkillId" TEXT NOT NULL,
    "targetSkillId" TEXT NOT NULL,
    "type" "SkillRelationshipType" NOT NULL,
    "strength" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "skill_relationships_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "skill_relationships_sourceSkillId_targetSkillId_type_key" ON "skill_relationships"("sourceSkillId", "targetSkillId", "type");

-- CreateIndex
CREATE INDEX "skill_relationships_sourceSkillId_idx" ON "skill_relationships"("sourceSkillId");

-- CreateIndex
CREATE INDEX "skill_relationships_targetSkillId_idx" ON "skill_relationships"("targetSkillId");

-- CreateIndex
CREATE INDEX "skill_relationships_type_idx" ON "skill_relationships"("type");

-- AddForeignKey
ALTER TABLE "skill_relationships" ADD CONSTRAINT "skill_relationships_sourceSkillId_fkey" FOREIGN KEY ("sourceSkillId") REFERENCES "skills"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skill_relationships" ADD CONSTRAINT "skill_relationships_targetSkillId_fkey" FOREIGN KEY ("targetSkillId") REFERENCES "skills"("id") ON DELETE CASCADE ON UPDATE CASCADE;