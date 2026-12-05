import React, { useState } from 'react';
import { Lock, MapPin } from 'lucide-react';
import { BIHAR_DISTRICTS, CROPS } from '../data/seedData';
import { validateBuyerRequirementWarnings } from '../services/matching';
import type { BuyerRequirement, CropType, PaymentTermType } from '../types';
import { GradeScheduleBar } from './ui/GradeScheduleBar';
import { WarningBanner } from './ui/WarningBanner';

interface BuyerTabProps {
  t: Record<string, string>;
  requirements: BuyerRequirement[];
  onAddRequirement: (req: BuyerRequirement) => void;
}

export const BuyerTab: React.FC<BuyerTabProps> = ({ t, requirements, onAddRequirement }) => {
  const [buyerName, setBuyerName] = useState('');
  const [buyerType, setBuyerType] = useState<BuyerRequirement['buyerType']>('Rice Mill');
  const [buyerPhone, setBuyerPhone] = useState('+91 99342 00112');
  const [district, setDistrict] = useState<string>('Nalanda');
  const [distanceKm, setDistanceKm] = useState(12);
  const [crop, setCrop] = useState<CropType>('Paddy');
  const [minQty, setMinQty] = useState(30);
  const [maxQty, setMaxQty] = useState(300);
  const [priceA, setPriceA] = useState(2340);
  const [priceB, setPriceB] = useState(2200);
  const [floorPrice, setFloorPrice] = useState(2020);
  const [floorRule, setFloorRule] = useState(
    'No purchase if moisture > 17% or foreign matter > 3%',
  );
  const [paymentTerms, setPaymentTerms] = useState<PaymentTermType>('Immediate UPI/Cash');
  const [mandiFeePct, setMandiFeePct] = useState(0);

  const creditCostPct =
    paymentTerms === 'Immediate UPI/Cash' ? 0 : paymentTerms === '7-Day Credit' ? 1.5 : 3.0;

  const warnings = validateBuyerRequirementWarnings(
    crop,
    { A: priceA, B: priceB },
    floorPrice,
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newReq: BuyerRequirement = {
      id: `buy-${Date.now()}`,
      buyerName: buyerName.trim() || `${district} ${buyerType}`,
      buyerType,
      buyerPhone: buyerPhone.trim() || '+91 99342 00112',
      district,
      distanceKm: Math.max(0, distanceKm),
      crop,
      minQuantityQuintals: Math.max(1, minQty),
      maxQuantityQuintals: Math.max(minQty, maxQty),
      gradePrices: { A: priceA, B: priceB },
      floorPrice,
      floorRule: floorRule.trim() || 'Minimum Grade B/Floor required',
      paymentTerms,
      creditCostPct,
      mandiFeePct: Math.max(0, mandiFeePct),
      transportRatePerKmPerQuintal: 2.5,
      createdAt: new Date().toISOString(),
      isSeeded: false,
    };
    onAddRequirement(newReq);
    setBuyerName('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      <div className="lg:col-span-5 bg-white border border-[#E2DDD2] rounded-lg p-6 sm:p-7">
        <div className="flex items-center gap-2 text-xs tracking-[0.1em] uppercase text-[#8C6D46] font-medium mb-1">
          <Lock className="w-3.5 h-3.5 text-[#143D2B]" />
          Pre-Inspection Contract
        </div>
        <h2 className="font-editorial text-2xl font-medium text-[#1A1D1B] mb-5">
          Publish Buyer Grade Offer
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#5A5E59] mb-1">{t.buyerName}</label>
              <input
                type="text"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                placeholder="e.g. Rajgir Agro Mill"
                className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#5A5E59] mb-1">{t.buyerType}</label>
              <select
                value={buyerType}
                onChange={(e) =>
                  setBuyerType(e.target.value as BuyerRequirement['buyerType'])
                }
                className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-3 py-2 text-sm"
              >
                <option value="Rice Mill">Rice Mill</option>
                <option value="Private Mandi">Private Mandi</option>
                <option value="Bulk Trader">Bulk Trader</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[#5A5E59] mb-1">{t.district}</label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-2.5 py-2 text-sm"
              >
                {BIHAR_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#5A5E59] mb-1">{t.distanceKm}</label>
              <input
                type="number"
                min={0}
                value={distanceKm}
                onChange={(e) => setDistanceKm(Number(e.target.value))}
                className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-2.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#5A5E59] mb-1">{t.crop}</label>
              <select
                value={crop}
                onChange={(e) => setCrop(e.target.value as CropType)}
                className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-2.5 py-2 text-sm"
              >
                {CROPS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#5A5E59] mb-1">{t.paymentTerms}</label>
              <select
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value as PaymentTermType)}
                className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-2.5 py-2 text-sm"
              >
                <option value="Immediate UPI/Cash">Immediate UPI/Cash (0%)</option>
                <option value="7-Day Credit">7-Day Credit (1.5% cost)</option>
                <option value="15-Day Credit">15-Day Credit (3% cost)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#5A5E59] mb-1">{t.mandiFeePct}</label>
              <input
                type="number"
                step="0.5"
                min={0}
                max={10}
                value={mandiFeePct}
                onChange={(e) => setMandiFeePct(Number(e.target.value))}
                className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[#5A5E59] mb-1">{t.minQty}</label>
              <input
                type="number"
                min={1}
                value={minQty}
                onChange={(e) => setMinQty(Number(e.target.value))}
                className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-2.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#5A5E59] mb-1">{t.maxQty}</label>
              <input
                type="number"
                min={1}
                value={maxQty}
                onChange={(e) => setMaxQty(Number(e.target.value))}
                className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-2.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#5A5E59] mb-1">Phone</label>
              <input
                type="text"
                value={buyerPhone}
                onChange={(e) => setBuyerPhone(e.target.value)}
                className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-2.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="rounded-md bg-[#F2EFE7] border border-[#E2DDD2] p-4 space-y-3">
            <div className="text-xs font-medium text-[#143D2B]">{t.gradePricesLocked}</div>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs text-[#5A5E59] mb-1">Grade A (₹/Q)</label>
                <input
                  type="number"
                  value={priceA}
                  onChange={(e) => setPriceA(Number(e.target.value))}
                  className="w-full rounded border border-[#E2DDD2] bg-white px-2.5 py-1.5 text-sm font-medium"
                />
              </div>
              <div>
                <label className="block text-xs text-[#5A5E59] mb-1">Grade B (₹/Q)</label>
                <input
                  type="number"
                  value={priceB}
                  onChange={(e) => setPriceB(Number(e.target.value))}
                  className="w-full rounded border border-[#E2DDD2] bg-white px-2.5 py-1.5 text-sm font-medium"
                />
              </div>
              <div>
                <label className="block text-xs text-[#8C2D19] mb-1">Floor (₹/Q)</label>
                <input
                  type="number"
                  value={floorPrice}
                  onChange={(e) => setFloorPrice(Number(e.target.value))}
                  className="w-full rounded border border-[#C59B95] bg-white px-2.5 py-1.5 text-sm font-medium text-[#8C2D19]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#5A5E59] mb-1">{t.floorRuleInput}</label>
              <input
                type="text"
                value={floorRule}
                onChange={(e) => setFloorRule(e.target.value)}
                className="w-full rounded border border-[#E2DDD2] bg-white px-2.5 py-1.5 text-xs"
              />
            </div>

            <WarningBanner warnings={warnings} />
          </div>

          <button
            type="submit"
            className="w-full rounded-md bg-[#143D2B] hover:bg-[#0E2C1F] text-white font-medium py-3 px-4 text-sm transition cursor-pointer"
          >
            {t.publishRequirement}
          </button>
        </form>
      </div>

      <div className="lg:col-span-7 space-y-4">
        <div className="border-b border-[#E2DDD2] pb-3">
          <h3 className="font-editorial text-2xl font-medium text-[#1A1D1B]">
            Buyer Requirements Marketplace
          </h3>
          <p className="text-xs text-[#5A5E59]">
            Published grade-to-price schedules, quality floor rules, and payment terms.
          </p>
        </div>

        <div className="divide-y divide-[#E2DDD2] border border-[#E2DDD2] rounded-lg bg-white">
          {requirements.map((req) => (
            <div key={req.id} className="p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="font-editorial text-xl font-medium text-[#1A1D1B]">
                    {req.buyerName}
                  </h4>
                  <div className="text-xs text-[#5A5E59] flex flex-wrap items-center gap-2 mt-0.5">
                    <span className="font-medium text-[#143D2B]">{req.crop}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {req.district} ({req.distanceKm} km)
                    </span>
                    <span>·</span>
                    <span>{req.minQuantityQuintals}–{req.maxQuantityQuintals} Q</span>
                    <span>·</span>
                    <span>{req.paymentTerms}</span>
                    <span>·</span>
                    <span>Fee {req.mandiFeePct}%</span>
                  </div>
                </div>
                <span className="text-[11px] text-[#8C6D46] font-medium">
                  {req.isSeeded ? t.seededBadge : t.userCreatedBadge}
                </span>
              </div>

              <GradeScheduleBar gradePrices={req.gradePrices} floorPrice={req.floorPrice} />

              <p className="text-xs text-[#5A5E59]">
                <strong className="text-[#1A1D1B] font-medium">Floor Rule:</strong> {req.floorRule}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
