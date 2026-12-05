import { AIPreGradeResponseSchema } from '../schemas/marketplaceSchemas';
import type { AIPreGrade, CropType, QualityChecklist } from '../types';

/**
 * Deterministic offline pre-grader based on standard grain checklist thresholds.
 * Always labelled "AI estimate, confirm at inspection".
 */
export function runOfflineChecklistPreGrade(
  crop: CropType,
  checklist: QualityChecklist,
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

  if (points >= 8) {
    primaryGrade = 'A';
    gradeRange = 'Grade A–B';
    confidence = 82;
  } else if (points >= 6) {
    primaryGrade = 'B';
    gradeRange = 'Grade A–B';
    confidence = 76;
  }

  return {
    gradeRange,
    primaryGrade,
    confidence,
    reasons,
    source: 'offline-checklist',
  };
}

/**
 * Calls Gemini Vision API when online + API key available + photo uploaded.
 * Falls back cleanly to offline checklist pre-grader on any error or offline state.
 */
export async function generateAIPreGrade(params: {
  crop: CropType;
  variety: string;
  checklist: QualityChecklist;
  photoDataUrl?: string;
  apiKey?: string;
}): Promise<AIPreGrade> {
  const { crop, variety, checklist, photoDataUrl, apiKey } = params;
  const effectiveKey = apiKey?.trim() || import.meta.env.VITE_GEMINI_API_KEY?.trim();

  if (!navigator.onLine || !effectiveKey || !photoDataUrl) {
    return runOfflineChecklistPreGrade(crop, checklist);
  }

  try {
    const match = photoDataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
    if (!match) {
      return runOfflineChecklistPreGrade(crop, checklist);
    }
    const [, mimeType, base64Data] = match;

    const prompt = `You are an agricultural quality pre-screener for Bihar, India.
Inspect this photo of ${crop} (${variety || 'standard variety'}) along with the farmer/FPO checklist:
- Moisture (meter/farmer-entered): ${checklist.moisturePct}%
- Broken/damaged: ${checklist.brokenPct}%
- Foreign matter: ${checklist.foreignMatterPct}%
- Discolored/chalky: ${checklist.discoloredPct}%
- Uniformity: ${checklist.uniformity}

Important: Do NOT claim to measure moisture from the photo. Do NOT claim field accuracy.
Return ONLY valid JSON:
{"primaryGrade":"A"|"B","gradeRange":"Grade A–B"|"Grade B (confirm vs Floor)","confidence":number_50_to_90,"reasons":["short reason 1","short reason 2","short reason 3"]}`;

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(effectiveKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mimeType, data: base64Data } },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        }),
      },
    );
    window.clearTimeout(timeoutId);

    if (!response.ok) {
      return runOfflineChecklistPreGrade(crop, checklist);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return runOfflineChecklistPreGrade(crop, checklist);
    }

    const rawJson: unknown = JSON.parse(rawText);
    const validated = AIPreGradeResponseSchema.safeParse(rawJson);
    if (!validated.success) {
      return runOfflineChecklistPreGrade(crop, checklist);
    }

    return {
      gradeRange: validated.data.gradeRange,
      primaryGrade: validated.data.primaryGrade,
      confidence: Math.max(45, Math.min(90, Math.round(validated.data.confidence))),
      reasons: validated.data.reasons.slice(0, 4),
      source: 'gemini-vision',
    };
  } catch {
    return runOfflineChecklistPreGrade(crop, checklist);
  }
}
