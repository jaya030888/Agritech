import { expect, test } from 'vitest';
import {
  AIPreGradeResponseSchema,
  BuyerRequirementInputSchema,
  FarmerListingInputSchema,
} from '../src/schemas/marketplaceSchemas';

test('AIPreGradeResponseSchema rejects malformed AI output and accepts valid output', () => {
  const valid = AIPreGradeResponseSchema.safeParse({
    primaryGrade: 'A',
    gradeRange: 'Grade A–B',
    confidence: 82,
    reasons: ['Moisture <= 14%', 'Low broken grains'],
  });
  expect(valid.success).toBe(true);

  const invalid = AIPreGradeResponseSchema.safeParse({
    primaryGrade: 'Z',
    confidence: 150,
    reasons: [],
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
