// Skill Intelligence Configuration
// Centralized configuration for evidence weighting and confidence calculation

export interface EvidenceWeights {
  SELF_REPORTED: number;
  PROJECT: number;
  CERTIFICATE: number;
  PORTFOLIO_ITEM: number;
  EXPERIENCE: number;
  ASSESSMENT_RESULT: number;
  OTHER: number;
}

export const EVIDENCE_WEIGHTS: EvidenceWeights = {
  SELF_REPORTED: 0.1,
  PROJECT: 0.3,
  CERTIFICATE: 0.25,
  PORTFOLIO_ITEM: 0.2,
  EXPERIENCE: 0.25,
  ASSESSMENT_RESULT: 0.4,
  OTHER: 0.15,
};

export interface ProficiencyBaseline {
  BEGINNER: number;
  INTERMEDIATE: number;
  ADVANCED: number;
  EXPERT: number;
}

export const PROFICIENCY_BASELINE: ProficiencyBaseline = {
  BEGINNER: 0.1,
  INTERMEDIATE: 0.3,
  ADVANCED: 0.6,
  EXPERT: 0.85,
};

export interface ConfidenceThresholds {
  LOW: number;
  MEDIUM: number;
  HIGH: number;
  VERY_HIGH: number;
}

export const CONFIDENCE_THRESHOLDS: ConfidenceThresholds = {
  LOW: 0.3,
  MEDIUM: 0.5,
  HIGH: 0.7,
  VERY_HIGH: 0.85,
};

export const MAX_CONFIDENCE = 1.0;
export const MIN_CONFIDENCE = 0.0;

export const DEFAULT_EVIDENCE_DECAY_DAYS = 365;
export const MAX_EVIDENCE_ITEMS_PER_TYPE = 10;

export function getEvidenceWeight(type: string): number {
  const weights: Record<string, number> = {
    SELF_REPORTED: EVIDENCE_WEIGHTS.SELF_REPORTED,
    PROJECT: EVIDENCE_WEIGHTS.PROJECT,
    CERTIFICATE: EVIDENCE_WEIGHTS.CERTIFICATE,
    PORTFOLIO_ITEM: EVIDENCE_WEIGHTS.PORTFOLIO_ITEM,
    EXPERIENCE: EVIDENCE_WEIGHTS.EXPERIENCE,
    ASSESSMENT_RESULT: EVIDENCE_WEIGHTS.ASSESSMENT_RESULT,
    OTHER: EVIDENCE_WEIGHTS.OTHER,
  };
  return weights[type] ?? EVIDENCE_WEIGHTS.OTHER;
}

export function getProficiencyBaseline(level: string): number {
  const baselines: Record<string, number> = {
    BEGINNER: PROFICIENCY_BASELINE.BEGINNER,
    INTERMEDIATE: PROFICIENCY_BASELINE.INTERMEDIATE,
    ADVANCED: PROFICIENCY_BASELINE.ADVANCED,
    EXPERT: PROFICIENCY_BASELINE.EXPERT,
  };
  return baselines[level] ?? PROFICIENCY_BASELINE.BEGINNER;
}

export function getConfidenceLevel(score: number): string {
  if (score >= CONFIDENCE_THRESHOLDS.VERY_HIGH) return 'VERY_HIGH';
  if (score >= CONFIDENCE_THRESHOLDS.HIGH) return 'HIGH';
  if (score >= CONFIDENCE_THRESHOLDS.MEDIUM) return 'MEDIUM';
  if (score >= CONFIDENCE_THRESHOLDS.LOW) return 'LOW';
  return 'VERY_LOW';
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}