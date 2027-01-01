import { BadRequestException, Injectable } from '@nestjs/common';
import { AiService, CompatibilityAnalysis } from '../ai/ai.service';

export type RelationType = 'romantic' | 'friendship' | 'work';

const VALID_MBTI_TYPES = new Set([
  'INTJ',
  'INTP',
  'ENTJ',
  'ENTP',
  'INFJ',
  'INFP',
  'ENFJ',
  'ENFP',
  'ISTJ',
  'ISFJ',
  'ESTJ',
  'ESFJ',
  'ISTP',
  'ISFP',
  'ESTP',
  'ESFP',
]);

const VALID_RELATIONS = new Set<RelationType>([
  'romantic',
  'friendship',
  'work',
]);

export interface CompatibilityResult extends CompatibilityAnalysis {
  typeA: string;
  typeB: string;
  relationType: RelationType;
  lang: 'fr' | 'en';
  cached: boolean;
}

@Injectable()
export class CompatibilityService {
  private cache = new Map<string, CompatibilityAnalysis>();
  private inFlight = new Map<string, Promise<CompatibilityAnalysis>>();

  constructor(private readonly aiService: AiService) {}

  private normalizeType(raw: string): string {
    const cleaned = (raw || '').trim().toUpperCase().split('-')[0];
    if (!VALID_MBTI_TYPES.has(cleaned)) {
      throw new BadRequestException(
        `Type MBTI invalide : "${raw}". Veuillez sélectionner l'un des 16 types.`,
      );
    }
    return cleaned;
  }

  private normalizeRelation(raw?: string): RelationType {
    const cleaned = (raw || 'romantic').trim().toLowerCase() as RelationType;
    if (!VALID_RELATIONS.has(cleaned)) {
      throw new BadRequestException(
        'Type de relation invalide (romantic, friendship ou work attendu).',
      );
    }
    return cleaned;
  }

  async analyze(
    rawTypeA: string,
    rawTypeB: string,
    rawRelation?: string,
    rawLang?: string,
  ): Promise<CompatibilityResult> {
    const typeA = this.normalizeType(rawTypeA);
    const typeB = this.normalizeType(rawTypeB);
    const relationType = this.normalizeRelation(rawRelation);
    const lang: 'fr' | 'en' = (rawLang || 'en').toLowerCase().startsWith('fr')
      ? 'fr'
      : 'en';

    const [sortedA, sortedB] = [typeA, typeB].sort();
    const cacheKey = `${sortedA}:${sortedB}:${relationType}:${lang}`;

    const cached = this.cache.get(cacheKey);
    if (cached) {
      return {
        typeA,
        typeB,
        relationType,
        lang,
        cached: true,
        ...cached,
      };
    }

    let pending = this.inFlight.get(cacheKey);
    if (!pending) {
      pending = this.aiService
        .generateCompatibilityAnalysis(sortedA, sortedB, relationType, lang)
        .then((result) => {
          this.cache.set(cacheKey, result);
          return result;
        })
        .finally(() => {
          this.inFlight.delete(cacheKey);
        });
      this.inFlight.set(cacheKey, pending);
    }

    const analysis = await pending;
    return {
      typeA,
      typeB,
      relationType,
      lang,
      cached: false,
      ...analysis,
    };
  }
}
