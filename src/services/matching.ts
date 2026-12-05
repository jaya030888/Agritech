import { REFERENCE_PRICES } from '../data/seedData';
import type {
  BuyerRequirement,
  CropType,
  FarmerListing,
  Grade,
  NetPayoutBreakdown,
  OfferSignal,
  QualityChecklist,
  RankedMatch,
} from '../types';

export function maskPhone(phone: string, revealed: boolean): string {
  if (revealed) return phone;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 6) return 'Hidden until deal accepted';
  return `+91 ${digits.slice(-10, -8)}XXXX${digits.slice(-4)} (Locked until both agree)`;
}

export function calculateNetPayout(params: {
  headlinePrice: number;
  distanceKm: number;
  transportRatePerKmPerQuintal: number;
  mandiFeePct: number;
  creditCostPct: number;
  quantityQuintals: number;
  mspPerQuintal: number;
}): NetPayoutBreakdown {
  const {
    headlinePrice,
    distanceKm,
    transportRatePerKmPerQuintal,
    mandiFeePct,
    creditCostPct,
    quantityQuintals,
    mspPerQuintal,
  } = params;

  const transportDeduction = Math.round(distanceKm * transportRatePerKmPerQuintal);
  const mandiFeeDeduction = Math.round((headlinePrice * mandiFeePct) / 100);
  const creditCostDeduction = Math.round((headlinePrice * creditCostPct) / 100);
  const netPayoutPerQuintal = Math.max(
    0,
    headlinePrice - transportDeduction - mandiFeeDeduction - creditCostDeduction,
  );
  const totalNetPayout = netPayoutPerQuintal * quantityQuintals;

  let signal: OfferSignal = 'low';
  if (netPayoutPerQuintal >= mspPerQuintal - 20) {
    signal = 'good';
  } else if (netPayoutPerQuintal >= mspPerQuintal - 130) {
    signal = 'fair';
  }

  return {
    headlinePrice,
    transportDeduction,
    mandiFeeDeduction,
    creditCostDeduction,
    netPayoutPerQuintal,
    totalNetPayout,
    signal,
  };
}

/**
 * Pure rule-based net-payout ranking so it works 100% offline.
 */
export function rankBuyersForListing(
  listing: FarmerListing,
  requirements: BuyerRequirement[],
  customDistanceOverrideKm?: number,
): RankedMatch[] {
  const ref = REFERENCE_PRICES[listing.crop];
  const matching = requirements.filter((req) => req.crop === listing.crop);

  const withPayout = matching.map((req) => {
    const estGrade = listing.aiPreGrade.primaryGrade;
    const headlinePrice = req.gradePrices[estGrade];
    const effectiveDistance =
      typeof customDistanceOverrideKm === 'number' && customDistanceOverrideKm >= 0
        ? customDistanceOverrideKm
        : req.distanceKm;

    const payout = calculateNetPayout({
      headlinePrice,
      distanceKm: effectiveDistance,
      transportRatePerKmPerQuintal: req.transportRatePerKmPerQuintal,
      mandiFeePct: req.mandiFeePct,
      creditCostPct: req.creditCostPct,
      quantityQuintals: listing.quantityQuintals,
      mspPerQuintal: ref.mspPerQuintal,
    });

    const mspDiff = payout.netPayoutPerQuintal - ref.mspPerQuintal;
    const reasons: string[] = [
      `Headline Grade ${estGrade}: ₹${headlinePrice}/Q`,
      `Transport (${effectiveDistance} km): -₹${payout.transportDeduction}/Q`,
      `Mandi/Weighing Fee (${req.mandiFeePct}%): -₹${payout.mandiFeeDeduction}/Q`,
      `Payment (${req.paymentTerms}, ${req.creditCostPct}%): -₹${payout.creditCostDeduction}/Q`,
    ];

    return {
      buyerReq: { ...req, distanceKm: effectiveDistance },
      payout,
      mspDiff,
      reasons,
    };
  });

  // Compute headline rank
  const byHeadline = [...withPayout].sort(
    (a, b) => b.payout.headlinePrice - a.payout.headlinePrice,
  );
  const headlineRankMap = new Map<string, number>();
  byHeadline.forEach((item, idx) => headlineRankMap.set(item.buyerReq.id, idx + 1));

  // Sort by Net Payout (what farmer actually receives)
  const byNet = [...withPayout].sort(
    (a, b) => b.payout.netPayoutPerQuintal - a.payout.netPayoutPerQuintal,
  );

  return byNet.map((item, idx) => ({
    buyerReq: item.buyerReq,
    headlineRank: headlineRankMap.get(item.buyerReq.id) ?? idx + 1,
    netRank: idx + 1,
    payout: item.payout,
    mspDiff: item.mspDiff,
    reasons: item.reasons,
  }));
}

export function computeContractHeadlinePrice(
  grade: Grade,
  gradePrices: { A: number; B: number },
): number | undefined {
  if (grade === 'Below Floor') return undefined;
  return gradePrices[grade];
}

/**
 * Trust & Safety: Catch unrealistic or inconsistent listings.
 */
export function validateListingWarnings(
  crop: CropType,
  checklist: QualityChecklist,
): string[] {
  const warnings: string[] = [];
  if (checklist.moisturePct > 18 && checklist.uniformity === 'High') {
    warnings.push(
      'Inconsistent listing: Moisture > 18% rarely pairs with High uniformity — re-check meter reading.',
    );
  }
  if (checklist.moisturePct > 16.5) {
    warnings.push(
      `High moisture (${checklist.moisturePct}%) for ${crop}: drying advised before transport. Consult your local KVK or agriculture officer for safe storage/drying.`,
    );
  }
  if (checklist.brokenPct === 0 && checklist.foreignMatterPct === 0) {
    warnings.push(
      '0% broken and 0% foreign matter is unusual for farm-gate grain; buyers will verify at inspection.',
    );
  }
  return warnings;
}

/**
 * Trust & Safety: Catch unrealistic buyer grade schedules.
 */
export function validateBuyerRequirementWarnings(
  crop: CropType,
  gradePrices: { A: number; B: number },
  floorPrice: number,
): string[] {
  const warnings: string[] = [];
  const ref = REFERENCE_PRICES[crop];
  if (gradePrices.B > gradePrices.A) {
    warnings.push('Inconsistent pricing: Grade B price cannot be higher than Grade A price.');
  }
  if (floorPrice > gradePrices.B) {
    warnings.push('Inconsistent pricing: Floor price should not exceed Grade B price.');
  }
  if (gradePrices.A > ref.mspPerQuintal * 1.45) {
    warnings.push(
      `Unusually high Grade A quote (₹${gradePrices.A}/Q vs MSP ₹${ref.mspPerQuintal}/Q) — verify buyer commitment.`,
    );
  }
  if (gradePrices.A < ref.mspPerQuintal * 0.7) {
    warnings.push(
      `Unusually low Grade A quote (₹${gradePrices.A}/Q vs MSP ₹${ref.mspPerQuintal}/Q) — well below market range.`,
    );
  }
  return warnings;
}
