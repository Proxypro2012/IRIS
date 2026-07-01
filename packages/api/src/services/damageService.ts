import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config';
import { unavailable } from '../errors';

/**
 * Claude Vision damage assessment. Accepts an uploaded photo, returns a
 * structured damage report. Uses claude-sonnet-4-6 (vision-capable) with a
 * JSON-only instruction; the response is validated before returning.
 */

export interface DamageAssessment {
  damageTypes: string[];
  severity: 'none' | 'minor' | 'moderate' | 'major' | 'destroyed';
  estimatedRepairCost: { low: number; mid: number; high: number };
  insuranceClaimRecommended: boolean;
  photos: Array<{ url: string; analysis: string }>;
}

const SYSTEM_PROMPT = `You are a property damage assessor for an insurance intelligence platform. Analyze the photo of property damage and respond with ONLY a JSON object (no markdown fence, no prose) with this exact shape:
{
  "damageTypes": string[],          // e.g. ["roof damage", "broken windows", "flooding"]
  "severity": "none" | "minor" | "moderate" | "major" | "destroyed",
  "estimatedRepairCost": { "low": number, "mid": number, "high": number },  // USD
  "insuranceClaimRecommended": boolean,
  "analysis": string                // 2-3 sentence professional assessment
}
Base repair costs on current US contractor rates. If the image shows no property damage, return severity "none" with empty damageTypes.`;

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!config.anthropicApiKey) {
    throw unavailable('Damage analysis unavailable: ANTHROPIC_API_KEY is not configured.');
  }
  if (!client) client = new Anthropic({ apiKey: config.anthropicApiKey });
  return client;
}

type ImageMediaType = 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp';

const SUPPORTED_TYPES: ImageMediaType[] = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

export function isSupportedImageType(mime: string): mime is ImageMediaType {
  return (SUPPORTED_TYPES as string[]).includes(mime);
}

export async function analyzeDamagePhoto(
  imageBuffer: Buffer,
  mediaType: ImageMediaType,
): Promise<DamageAssessment> {
  const anthropic = getClient();

  const response = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1500,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: mediaType,
              data: imageBuffer.toString('base64'),
            },
          },
          { type: 'text', text: 'Assess the property damage in this photo.' },
        ],
      },
    ],
  });

  const textBlock = response.content.find(
    (block): block is Anthropic.TextBlock => block.type === 'text',
  );
  if (!textBlock) {
    throw unavailable('Damage analysis returned no result.');
  }

  // Tolerate a stray markdown fence despite the instruction.
  const jsonText = textBlock.text.replace(/^```(?:json)?\s*/m, '').replace(/```\s*$/m, '').trim();
  const parsed = JSON.parse(jsonText) as {
    damageTypes?: string[];
    severity?: DamageAssessment['severity'];
    estimatedRepairCost?: { low?: number; mid?: number; high?: number };
    insuranceClaimRecommended?: boolean;
    analysis?: string;
  };

  return {
    damageTypes: Array.isArray(parsed.damageTypes) ? parsed.damageTypes : [],
    severity: parsed.severity ?? 'none',
    estimatedRepairCost: {
      low: parsed.estimatedRepairCost?.low ?? 0,
      mid: parsed.estimatedRepairCost?.mid ?? 0,
      high: parsed.estimatedRepairCost?.high ?? 0,
    },
    insuranceClaimRecommended: Boolean(parsed.insuranceClaimRecommended),
    photos: [{ url: 'inline-upload', analysis: parsed.analysis ?? '' }],
  };
}
