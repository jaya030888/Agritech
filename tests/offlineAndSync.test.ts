import { expect, test } from 'vitest';
import { SEEDED_BUYER_REQUIREMENTS, SEEDED_CONTRACTS, SEEDED_LISTINGS } from '../src/data/seedData';
import { computePhotoHash } from '../src/services/imageCompress';
import {
  calculateNetPayout,
  rankBuyersForListing,
  validateBuyerRequirementWarnings,
  validateListingWarnings,
} from '../src/services/matching';
import { computeBackoffMs, mergeContractSafely } from '../src/services/syncEngine';

test('Net payout arithmetic flips headline rank in favor of local immediate-UPI mill', () => {
  const listing = SEEDED_LISTINGS[0];
  const ranked = rankBuyersForListing(listing, SEEDED_BUYER_REQUIREMENTS);

  expect(ranked.length).toBe(3);
  expect(ranked[0].buyerReq.id).toBe('buy-2'); // Nalanda Agro Rice Mill
  expect(ranked[0].netRank).toBe(1);
  expect(ranked[0].headlineRank).toBe(2);
  expect(ranked[0].payout.netPayoutPerQuintal).toBe(2300);

  // Patna Private Mandi had highest headline (2380) but lowest net payout
  const patna = ranked.find((r) => r.buyerReq.id === 'buy-1');
  expect(patna).toBeTruthy();
  expect(patna!.headlineRank).toBe(1);
  expect(patna!.netRank).toBe(3);
  expect(patna!.payout.netPayoutPerQuintal).toBeLessThan(ranked[0].payout.netPayoutPerQuintal);
});

test('calculateNetPayout assigns green/amber/red signals accurately', () => {
  const good = calculateNetPayout({
    headlinePrice: 2320,
    distanceKm: 8,
    transportRatePerKmPerQuintal: 2.5,
    mandiFeePct: 0,
    creditCostPct: 0,
    quantityQuintals: 100,
    mspPerQuintal: 2300,
  });
  expect(good.signal).toBe('good');

  const low = calculateNetPayout({
    headlinePrice: 2380,
    distanceKm: 45,
    transportRatePerKmPerQuintal: 2.5,
    mandiFeePct: 2,
    creditCostPct: 3,
    quantityQuintals: 100,
    mspPerQuintal: 2300,
  });
  expect(low.signal).toBe('low');
});

test('Accepted and disputed contracts cannot be silently overwritten during sync', () => {
  const base = SEEDED_CONTRACTS[0];
  const acceptedLocal = { ...base, status: 'accepted' as const };
  const incoming = { ...base, status: 'inspected' as const, computedHeadlinePrice: 2100 };

  const mergedAccepted = mergeContractSafely(acceptedLocal, incoming);
  expect(mergedAccepted.status).toBe('accepted');
  expect(mergedAccepted.computedHeadlinePrice).toBe(base.computedHeadlinePrice);

  const disputedLocal = { ...base, status: 'disputed' as const, disputeReason: 'Meter mismatch' };
  const mergedDisputed = mergeContractSafely(disputedLocal, incoming);
  expect(mergedDisputed.status).toBe('disputed');
});

test('Exponential backoff caps at 30 seconds', () => {
  expect(computeBackoffMs(0)).toBe(1000);
  expect(computeBackoffMs(1)).toBe(2000);
  expect(computeBackoffMs(2)).toBe(4000);
  expect(computeBackoffMs(10)).toBe(30000);
});

test('Photo hash deduplicates identical image payloads', () => {
  const sampleA = 'data:image/webp;base64,AAAAABBBBBCCCCCDDDDDEEEEE';
  const sampleB = 'data:image/webp;base64,AAAAABBBBBCCCCCDDDDDEEEEE';
  const sampleC = 'data:image/webp;base64,ZZZZZYYYYYXXXXXWWWWWVVVVV';
  expect(computePhotoHash(sampleA)).toBe(computePhotoHash(sampleB));
  expect(computePhotoHash(sampleA)).not.toBe(computePhotoHash(sampleC));
});

test('Trust & safety validators flag inconsistent listings and unrealistic prices', () => {
  const listingWarnings = validateListingWarnings('Paddy', {
    moisturePct: 19.5,
    brokenPct: 0,
    foreignMatterPct: 0,
    discoloredPct: 0,
    uniformity: 'High',
  });
  expect(listingWarnings.length).toBeGreaterThanOrEqual(2);

  const buyerWarnings = validateBuyerRequirementWarnings('Paddy', { A: 2200, B: 2350 }, 2400);
  expect(buyerWarnings.length).toBeGreaterThanOrEqual(2);
});
