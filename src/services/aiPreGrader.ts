import { GradeApiResponseSchema } from '../schemas/marketplaceSchemas';
import type { AIPreGrade, CropType, QualityChecklist } from '../types';

/**
 * Deterministic offline pre-grader based on standard grain checklist thresholds.
 * Used when offline, when AI is skipped, or when /api/grade fails/times out.
 */
export function runOfflineChecklistPreGrade(
  crop: CropType,
  checklist: QualityChecklist,
  fallbackMessage?: string,
): AIPreGrade {
  const reasons: string[] = [];
  let points = 0;

  const maxGradeAMoisture = crop === 'Maize' ? 14.5 : 14.0;
  if (checklist.moisturePct <= maxGradeAMoisture) {
    points += 3;
    reasons.push(`Meter/farmer moisture ${checklist.moisturePct}% <= ${maxGradeAMoisture}%`);
  } else if (checklist.moisturePct <= 16.0) {
    points += 2;
    reasons.push(`Moisture ${checklist.moisturePct}% fits Grade B range (${maxGradeAMoisture}–16%)`);
  } else {
    points += 1;
    reasons.push(`High moisture (${checklist.moisturePct}%) — Grade B or Floor risk`);
  }

  if (checklist.brokenPct <= 3.0) {
    points += 3;
    reasons.push(`Low broken grains (${checklist.brokenPct}% <= 3%)`);
  } else if (checklist.brokenPct <= 6.0) {
    points += 2;
    reasons.push(`Moderate broken grains (${checklist.brokenPct}%)`);
  } else {
    points += 1;
    reasons.push(`Higher broken grains (${checklist.brokenPct}% > 6%)`);
  }

  if (checklist.foreignMatterPct <= 1.0) {
    points += 2;
    reasons.push(`Clean sample: foreign matter ${checklist.foreignMatterPct}% <= 1%`);
  } else {
    reasons.push(`Foreign matter ${checklist.foreignMatterPct}% > 1% — cleaning advised`);
  }

  if (checklist.uniformity === 'High') {
    points += 1;
    reasons.push('High grain uniformity reported');
  }

  let primaryGrade: 'A' | 'B' = 'B';
  let gradeRange = 'Grade B (confirm vs Floor)';
  let confidence = 74;
  let confidenceLabel: 'low' | 'medium' | 'high' = 'medium';

  if (points >= 8) {
    primaryGrade = 'A';
    gradeRange = 'Grade A–B';
    confidence = 82;
    confidenceLabel = 'medium';
  }

  return {
    gradeRange,
    primaryGrade,
    confidence,
    confidenceLabel,
    fallbackMessage,
    reasons,
    source: 'offline-checklist',
  };
}

/**
 * Calls the serverless /api/grade endpoint when online with a photo.
 * Never sends personal data (names, phones, locations) and never holds an API key.
 * Falls back cleanly to manual/checklist pre-grader on any failure or timeout.
 */
export async function generateAIPreGrade(params: {
  crop: CropType;
  checklist: QualityChecklist;
  photoDataUrl?: string;
  endpointUrl?: string;
}): Promise<AIPreGrade> {
  const baseUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '') || '';
  const { crop, checklist, photoDataUrl, endpointUrl = `${baseUrl}/api/grade` } = params;

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return runOfflineChecklistPreGrade(
      crop,
      checklist,
      'Offline: using manual checklist estimate. You can adjust the grade below.',
    );
  }

  if (!photoDataUrl) {
    return runOfflineChecklistPreGrade(crop, checklist);
  }

  const match = photoDataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
  if (!match) {
    return runOfflineChecklistPreGrade(
      crop,
      checklist,
      'Invalid photo format — using manual checklist estimate.',
    );
  }
  const [, mimeType, imageBase64] = match;

  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), 15_000);

  try {
    // Only send anonymous crop + checklist + compressed photo (no names/phones/locations)
    const response = await fetch(endpointUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        imageBase64,
        mimeType,
        checklist: {
          crop,
          moisturePct: checklist.moisturePct,
          brokenPct: checklist.brokenPct,
          foreignMatterPct: checklist.foreignMatterPct,
          uniformity: checklist.uniformity,
        },
      }),
    });

    if (!response.ok) {
      return runOfflineChecklistPreGrade(
        crop,
        checklist,
        'AI pre-grade service unavailable — switched to manual checklist grade.',
      );
    }

    const rawJson: unknown = await response.json();
    const validated = GradeApiResponseSchema.safeParse(rawJson);
    if (!validated.success) {
      return runOfflineChecklistPreGrade(
        crop,
        checklist,
        'AI response was invalid — switched to manual checklist grade.',
      );
    }

    const data = validated.data;
    const isUnsure = data.grade_range.includes('unsure') || data.needs_retake;
    const primaryGrade: 'A' | 'B' = data.grade_range.includes('A') && !isUnsure ? 'A' : 'B';
    const gradeRange = isUnsure
      ? 'Unsure (Retake Recommended)'
      : `Grade ${data.grade_range.join('–')}`;
    const confidence =
      data.confidence === 'high' ? 85 : data.confidence === 'medium' ? 70 : 45;

    return {
      gradeRange,
      primaryGrade,
      confidence,
      confidenceLabel: data.confidence,
      photoQuality: data.photo_quality,
      needsRetake: data.needs_retake,
      reasons: data.reasons,
      source: 'serverless-gemini',
    };
  } catch {
    return runOfflineChecklistPreGrade(
      crop,
      checklist,
      'AI request timed out or failed — switched to manual checklist grade.',
    );
  } finally {
    globalThis.clearTimeout(timeoutId);
  }
}
