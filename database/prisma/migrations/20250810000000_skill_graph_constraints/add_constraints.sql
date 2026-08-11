ALTER TABLE "skill_relationships"
ADD CONSTRAINT "skill_relationships_strength_check" CHECK ("strength" >= 0.0 AND "strength" <= 1.0);

ALTER TABLE "skill_relationships"
ADD CONSTRAINT "skill_relationships_no_self_ref" CHECK ("sourceSkillId" <> "targetSkillId");