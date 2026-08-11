// AI Skill Extraction Service
// Orchestrates skill extraction, normalization, and result storage

import prismaClient from '../../lib/prisma';
import { createProviderFromEnv } from '../ai';
import { buildExtractionPrompt, buildNormalizationPrompt, SYSTEM_PROMPT } from './prompts/extraction';
import { AIProviderType } from './types';

export interface ExtractedSkill {
  name: string;
  evidence: string;
  confidence: number;
  reason: string;
}

export interface NormalizedSkill {
  skillName: string;
  matched: boolean;
  matchedSkillId?: string;
  matchedSkillName?: string;
  confidence: number;
  reason: string;
}

export interface ExtractionResult {
  jobId: string;
  skills: Array<{
    originalName: string;
    normalized: NormalizedSkill;
    extractionConfidence: number;
    evidence: string;
    reason: string;
  }>;
  tokensUsed?: {
    input: number;
    output: number;
    total: number;
  };
  latencyMs: number;
}

export class SkillExtractionService {
  private provider = createProviderFromEnv();

  async extractSkills(
    userId: string,
    text: string,
    context?: string
  ): Promise<ExtractionResult> {
    if (!this.provider) {
      throw new Error('AI provider not configured. Set AI_PROVIDER, AI_MODEL, and AI_API_KEY environment variables.');
    }

    // Validate input
    if (!text || text.trim().length < 10) {
      throw new Error('Input text too short. Minimum 10 characters required.');
    }

    if (text.length > 50000) {
      throw new Error('Input text too long. Maximum 50,000 characters allowed.');
    }

    // Create extraction job record
    const inputTextHash = this.hashText(text);
    const job = await prismaClient.aIExtractionJob.create({
      data: {
        userId,
        inputText: text,
        inputTextHash,
        status: 'PROCESSING',
        providerType: this.getProviderType().toUpperCase() as any,
        model: process.env.AI_MODEL,
      },
    });

    try {
      // Step 1: Extract skills from text
      const prompt = buildExtractionPrompt(text);
      const extraction = await this.extractFromAI(prompt);

      // Step 2: Normalize extracted skills against catalog
      const normalizedSkills = await this.normalizeSkills(extraction.skills);

      // Step 3: Store results
      const results = await this.storeResults(job.id, extraction.skills, normalizedSkills);

      // Update job status
      await prismaClient.aIExtractionJob.update({
        where: { id: job.id },
        data: {
          status: 'COMPLETED',
          inputTokens: extraction.tokensUsed?.input,
          outputTokens: extraction.tokensUsed?.output,
          latencyMs: extraction.latencyMs,
          completedAt: new Date(),
        },
      });

      return {
        jobId: job.id,
        skills: results,
        tokensUsed: extraction.tokensUsed,
        latencyMs: extraction.latencyMs,
      };
    } catch (error) {
      // Update job with error
      await prismaClient.aIExtractionJob.update({
        where: { id: job.id },
        data: {
          status: 'FAILED',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
          completedAt: new Date(),
        },
      });
      throw error;
    }
  }

  private async extractFromAI(prompt: string): Promise<{
    skills: ExtractedSkill[];
    tokensUsed?: { input: number; output: number; total: number };
    latencyMs: number;
  }> {
    const startTime = Date.now();
    
    if (!this.provider) {
      throw new Error('AI provider not available');
    }

    const result = await this.provider.complete({
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: prompt },
      ],
      responseFormat: 'json',
      temperature: 0.1,
      maxTokens: 2048,
    });

    const latencyMs = Date.now() - startTime;

    // Parse JSON response
    let parsed: { skills: ExtractedSkill[] };
    try {
      parsed = JSON.parse(result.content);
    } catch (e) {
      throw new Error(`Failed to parse AI response as JSON: ${e}`);
    }

    // Validate structure
    if (!parsed.skills || !Array.isArray(parsed.skills)) {
      throw new Error('AI response missing "skills" array');
    }

    // Validate each skill
    for (const skill of parsed.skills) {
      if (!skill.name || typeof skill.name !== 'string') {
        throw new Error('Skill missing required "name" field');
      }
      if (typeof skill.confidence !== 'number' || skill.confidence < 0 || skill.confidence > 1) {
        throw new Error(`Invalid confidence for skill "${skill.name}": must be 0-1`);
      }
    }

    return {
      skills: parsed.skills,
      tokensUsed: result.usage ? {
        input: result.usage.promptTokens,
        output: result.usage.completionTokens,
        total: result.usage.totalTokens,
      } : undefined,
      latencyMs,
    };
  }

  async normalizeSkills(extractedSkills: ExtractedSkill[]): Promise<NormalizedSkill[]> {
    // Fetch current skill catalog
    const catalog = await prismaClient.skill.findMany({
      select: { id: true, name: true, slug: true, category: true },
    });

    const normalized: NormalizedSkill[] = [];

    for (const skill of extractedSkills) {
      // First try exact match by name or slug
      const exactMatch = catalog.find(s => 
        s.name.toLowerCase() === skill.name.toLowerCase() ||
        s.slug.toLowerCase() === skill.name.toLowerCase().replace(/\s+/g, '-')
      );

      if (exactMatch) {
        normalized.push({
          skillName: skill.name,
          matched: true,
          matchedSkillId: exactMatch.id,
          matchedSkillName: exactMatch.name,
          confidence: 1.0,
          reason: 'Exact match found in catalog',
        });
        continue;
      }

      // Try alias match
      const alias = await prismaClient.skillAlias.findFirst({
        where: {
          normalizedAlias: skill.name.toLowerCase().replace(/\s+/g, '-'),
        },
        include: { skill: true },
      });

      if (alias) {
        normalized.push({
          skillName: skill.name,
          matched: true,
          matchedSkillId: alias.skill.id,
          matchedSkillName: alias.skill.name,
          confidence: 0.95,
          reason: 'Matched via skill alias',
        });
        continue;
      }

      // Try fuzzy match using AI for ambiguous cases
      const fuzzyMatch = await this.fuzzyMatchSkill(skill.name, catalog);
      if (fuzzyMatch) {
        normalized.push(fuzzyMatch);
        continue;
      }

      // No match found
      normalized.push({
        skillName: skill.name,
        matched: false,
        confidence: 0,
        reason: 'No matching skill found in catalog',
      });
    }

    return normalized;
  }

  private async fuzzyMatchSkill(skillName: string, catalog: Array<{id: string; name: string; slug: string; category: string}>): Promise<NormalizedSkill | null> {
    // Use AI for fuzzy matching ambiguous skills
    try {
      if (!this.provider) return null;

      const prompt = `Given a skill name "${skillName}" and the following skill catalog, determine if it matches any existing skill.

Catalog:
${catalog.map(s => `- ${s.name} (${s.slug}) [${s.category}]`).join('\n')}

Return JSON:
{
  "matched": true/false,
  "matchedSkillId": "id if matched",
  "matchedSkillName": "name if matched",
  "confidence": 0.0-1.0,
  "reason": "explanation"
}`;

      const result = await this.provider.complete({
        messages: [
          { role: 'system', content: 'You are a skill normalization assistant. Match skills to catalog.' },
          { role: 'user', content: `Skill to normalize: "${skillName}"` },
        ],
        responseFormat: 'json',
        temperature: 0.1,
        maxTokens: 512,
      });

      const parsed = JSON.parse(result.content);
      if (parsed.matched && parsed.matchedSkillId) {
        return {
          skillName,
          matched: true,
          matchedSkillId: parsed.matchedSkillId,
          matchedSkillName: parsed.matchedSkillName,
          confidence: parsed.confidence,
          reason: parsed.reason,
        };
      }
    } catch {
      // Ignore fuzzy match errors, return null
    }

    return null;
  }

  private async storeResults(
    jobId: string,
    extractedSkills: ExtractedSkill[],
    normalizedSkills: NormalizedSkill[]
  ): Promise<Array<{
    originalName: string;
    normalized: NormalizedSkill;
    extractionConfidence: number;
    evidence: string;
    reason: string;
  }>> {
    const results = [];

    for (let i = 0; i < extractedSkills.length; i++) {
      const extracted = extractedSkills[i];
      const normalized = normalizedSkills[i];

      const result = await prismaClient.aIExtractionResult.create({
        data: {
          jobId,
          skillName: extracted.name,
          skillSlug: normalized.matched ? normalized.matchedSkillName?.toLowerCase().replace(/\s+/g, '-') : extracted.name.toLowerCase().replace(/\s+/g, '-'),
          matchedSkillId: normalized.matchedSkillId,
          isMatched: normalized.matched,
          confidence: extracted.confidence,
          evidenceSnippet: extracted.evidence,
          reasoning: extracted.reason,
        },
      });

      results.push({
        originalName: extracted.name,
        normalized,
        extractionConfidence: extracted.confidence,
        evidence: extracted.evidence,
        reason: extracted.reason,
      });
    }

    return results;
  }

  private getProviderType(): AIProviderType {
    const type = process.env.AI_PROVIDER;
    if (type === 'openai' || type === 'anthropic' || type === 'local' || type === 'custom') {
      return type;
    }
    return 'local';
  }

  private hashText(text: string): string {
    // Simple hash for deduplication
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(16);
  }
}

export const skillExtractionService = new SkillExtractionService();