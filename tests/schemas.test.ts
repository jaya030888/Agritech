import { expect, test } from 'vitest';
import {
  BuyerRequirementInputSchema,
  FarmerListingInputSchema,
  GradeApiResponseSchema,
} from '../src/schemas/marketplaceSchemas';

test('GradeApiResponseSchema rejects malformed AI output and accepts valid output', () => {
  const valid = GradeApiResponseSchema.safeParse({
    grade_range: ['B', 'A'],
    confidence: 'medium',
    reasons: ['Moisture <= 14%', 'Low broken grains'],
    photo_quality: 'good',
    needs_retake: false,
  });
  expect(valid.success).toBe(true);

  const invalid = GradeApiResponseSchema.safeParse({
    grade_range: ['Z'],
    confidence: 'high',
    reasons: [],
    photo_quality: 'good',
    needs_retake: false,
  });
  expect(invalid.success).toBe(false);
});

test('BuyerRequirementInputSchema enforces Grade A >= Grade B >= Floor', () => {
  const valid = BuyerRequirementInputSchema.safeParse({
    buyerName: 'Nalanda Agro Mill',
    district: 'Nalanda',
    distanceKm: 8,
    crop: 'Paddy',
    minQuantityQuintals: 25,
    maxQuantityQuintals: 300,
    gradePrices: { A: 2320, B: 2190 },
    floorPrice: 2020,
    mandiFeePct: 0,
  });
  expect(valid.success).toBe(true);

  const inverted = BuyerRequirementInputSchema.safeParse({
    buyerName: 'Invalid Buyer',
    district: 'Nalanda',
    distanceKm: 8,
    crop: 'Paddy',
    minQuantityQuintals: 25,
    maxQuantityQuintals: 300,
    gradePrices: { A: 2100, B: 2300 },
    floorPrice: 2020,
    mandiFeePct: 0,
  });
  expect(inverted.success).toBe(false);
});

test('FarmerListingInputSchema validates moisture and quantity bounds', () => {
  const invalid = FarmerListingInputSchema.safeParse({
    sellerName: 'Test FPO',
    district: 'Nalanda',
    crop: 'Paddy',
    quantityQuintals: 0,
    checklist: {
      moisturePct: 50,
      brokenPct: 2,
      foreignMatterPct: 1,
      discoloredPct: 1,
      uniformity: 'High',
    },
  });
  expect(invalid.success).toBe(false);
});
