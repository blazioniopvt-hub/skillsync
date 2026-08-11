-- Skill Graph Constraints
-- Add check constraint for strength (0.0 to 1.0)
-- Add check constraint to prevent self-references for directional relationship types

ALTER TABLE "skill_relationships"
ADD CONSTRAINT "skill_relationships_strength_check" CHECK ("strength" >= 0.0 AND "strength" <= 1.0);

-- For directional relationship types (PREREQUISITE, SUBSKILL, SPECIALIZATION), prevent self-references
-- For symmetric types (RELATED, COMPLEMENTARY), self-references are also prevented
ALTER TABLE "skill_relationships"
ADD CONSTRAINT "skill_relationships_no_self_ref" CHECK ("sourceSkillId" <> "targetSkillId");