import { z } from 'zod';

export const CropTypeSchema = z.enum(['Paddy', 'Wheat', 'Maize']);

export const GradeSchema = z.enum(['A', 'B', 'Below Floor']);

export const QualityChecklistSchema = z.object({
  moisturePct: z.number().min(5).max(35),
  brokenPct: z.number().min(0).max(50),
  foreignMatterPct: z.number().min(0).max(25),
  discoloredPct: z.number().min(0).max(50),
  uniformity: z.enum(['High', 'Medium', 'Low']),
});

export const FarmerListingInputSchema = z.object({
  sellerName: z.string().min(1).max(120),
  district: z.string().min(1).max(60),
  crop: CropTypeSchema,
  quantityQuintals: z.number().int().min(1).max(10000),
  expectedPricePerQuintal: z.number().min(100).max(50000).optional(),
  checklist: QualityChecklistSchema,
});

export const BuyerRequirementInputSchema = z
  .object({
    buyerName: z.string().min(1).max(120),
    district: z.string().min(1).max(60),
    distanceKm: z.number().min(0).max(1000),
    crop: CropTypeSchema,
    minQuantityQuintals: z.number().int().min(1),
    maxQuantityQuintals: z.number().int().min(1),
    gradePrices: z.object({
      A: z.number().min(100).max(50000),
      B: z.number().min(100).max(50000),
    }),
    floorPrice: z.number().min(100).max(50000),
    mandiFeePct: z.number().min(0).max(15),
  })
  .refine((data) => data.gradePrices.B <= data.gradePrices.A, {
    message: 'Grade B price cannot exceed Grade A price',
  })
  .refine((data) => data.floorPrice <= data.gradePrices.B, {
    message: 'Floor price cannot exceed Grade B price',
  });

export const GradeApiResponseSchema = z.object({
  grade_range: z
    .array(z.enum(['A', 'B', 'C', 'unsure']))
    .min(1)
    .max(2),
  confidence: z.enum(['low', 'medium', 'high']),
  reasons: z.array(z.string().min(1).max(200)).min(1).max(5),
  photo_quality: z.enum(['poor', 'ok', 'good']),
  needs_retake: z.boolean(),
});
