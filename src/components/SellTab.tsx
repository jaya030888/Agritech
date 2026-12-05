import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  Clock,
  MapPin,
  Minus,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Truck,
  WifiOff,
} from 'lucide-react';
import { BIHAR_DISTRICTS, CROPS, REFERENCE_PRICES } from '../data/seedData';
import { generateAIPreGrade, runOfflineChecklistPreGrade } from '../services/aiPreGrader';
import { compressPhotoOnPhone } from '../services/imageCompress';
import { rankBuyersForListing, validateListingWarnings } from '../services/matching';
import type {
  BuyerRequirement,
  CropType,
  FarmerListing,
  PendingPhoto,
  QualityChecklist,
} from '../types';

interface SellTabProps {
  t: Record<string, string>;
  listings: FarmerListing[];
  buyerRequirements: BuyerRequirement[];
  pendingPhotos: PendingPhoto[];
  isOnline: boolean;
  lastUpdatedAt?: string;
  onSaveListing: (
    listing: FarmerListing,
    isDraft: boolean,
    photoPayload?: {
      dataUrl: string;
      mimeType: string;
      sizeKb: number;
      photoHash: string;
    },
  ) => Promise<void>;
  onRetryPhoto: (photoId: string) => void;
  onCreateContract: (
    listing: FarmerListing,
    buyerReq: BuyerRequirement,
    requestType: 'sample' | 'visit',
  ) => void;
}

const CROP_ICONS: Record<CropType, string> = {
  Paddy: '🌾',
  Wheat: '🌿',
  Maize: '🌽',
};

const BIHAR_VILLAGES: Record<string, string[]> = {
  Nalanda: ['Harnaut', 'Asthawan', 'Rajgir', 'Chandi', 'Bihar Sharif'],
  Patna: ['Bakhtiyarpur', 'Barh', 'Mokama', 'Bihta', 'Masaurhi'],
  Rohtas: ['Sasaram', 'Bikramganj', 'Dehri', 'Kargahar'],
  Purnia: ['Banmankhi', 'Kasba', 'Dhamdaha', 'Baisi'],
  Begusarai: ['Bakhri', 'Teghra', 'Ballia', 'Cheria Bariarpur'],
  Gaya: ['Tekari', 'Sherghati', 'Bodh Gaya', 'Wazirganj'],
};

export const SellTab: React.FC<SellTabProps> = ({
  t,
  listings,
  buyerRequirements,
  pendingPhotos,
  isOnline,
  lastUpdatedAt,
  onSaveListing,
  onRetryPhoto,
  onCreateContract,
}) => {
  const [step, setStep] = useState<number>(0);
  const [crop, setCrop] = useState<CropType>(
    () => (localStorage.getItem('mandifair_last_crop') as CropType) || 'Paddy',
  );
  const [variety, setVariety] = useState<string>('Swarna / MTU-7029');
  const [quantityQuintals, setQuantityQuintals] = useState<number>(100);
  const [expectedPrice, setExpectedPrice] = useState<number>(2300);
  const [harvestDate, setHarvestDate] = useState<string>('2026-11-28');
  const [district, setDistrict] = useState<string>(
    () => localStorage.getItem('mandifair_last_district') || 'Nalanda',
  );
  const [village, setVillage] = useState<string>(
    () => localStorage.getItem('mandifair_last_village') || 'Harnaut',
  );
  const [sellerName, setSellerName] = useState<string>('');
  const [checklist, setChecklist] = useState<QualityChecklist>({
    moisturePct: 13.6,
    brokenPct: 2.8,
    foreignMatterPct: 0.8,
    discoloredPct: 1.4,
    uniformity: 'High',
  });
  const [skipAI, setSkipAI] = useState<boolean>(false);
  const [manualGrade, setManualGrade] = useState<'A' | 'B'>('A');
  const [aiPreview, setAiPreview] = useState<ReturnType<typeof runOfflineChecklistPreGrade> | null>(
    null,
  );
  const [isEvaluatingAI, setIsEvaluatingAI] = useState(false);
  const [photoPayload, setPhotoPayload] = useState<
    { dataUrl: string; mimeType: string; sizeKb: number; photoHash: string } | undefined
  >(undefined);
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [selectedListingId, setSelectedListingId] = useState<string>(listings[0]?.id ?? '');
  const [distanceOverride, setDistanceOverride] = useState<string>('');
  const [visibleOfferCount, setVisibleOfferCount] = useState<number>(3);

  const listingWarnings = validateListingWarnings(crop, checklist);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressPhotoOnPhone(file, 1000, 0.72);
      setPhotoPayload(compressed);
      if (!skipAI) {
        setIsEvaluatingAI(true);
        const estimate = await generateAIPreGrade({
          crop,
          checklist,
          photoDataUrl: compressed.dataUrl,
        });
        setAiPreview(estimate);
        setManualGrade(estimate.primaryGrade);
        setIsEvaluatingAI(false);
      }
    } catch {
      setIsEvaluatingAI(false);
    }
  };

  const handleSave = async (asDraft: boolean) => {
    setIsSaving(true);
    try {
      localStorage.setItem('mandifair_last_crop', crop);
      localStorage.setItem('mandifair_last_district', district);
      localStorage.setItem('mandifair_last_village', village);

      const baseEstimate = skipAI
        ? {
            gradeRange: `Manual Grade ${manualGrade}`,
            primaryGrade: manualGrade,
            confidence: 100,
            confidenceLabel: 'high' as const,
            reasons: ['Farmer/FPO skipped AI and selected grade manually (confirm at inspection)'],
            source: 'offline-checklist' as const,
          }
        : aiPreview ??
          (isOnline
            ? await generateAIPreGrade({
                crop,
                checklist,
                photoDataUrl: photoPayload?.dataUrl,
              })
            : runOfflineChecklistPreGrade(crop, checklist));

      const aiPreGrade = {
        ...baseEstimate,
        primaryGrade: manualGrade, // Respect user's override if changed
      };

      const newListing: FarmerListing = {
        id: `lst-${Date.now()}`,
        operationId: crypto.randomUUID(),
        sellerName: sellerName.trim() || `${village}, ${district} FPO`,
        sellerRole: 'FPO',
        sellerPhone: '+91 98350 11223',
        district,
        village,
        crop,
        variety: variety.trim() || 'Standard',
        quantityQuintals: Math.max(1, quantityQuintals),
        expectedPricePerQuintal: expectedPrice,
        harvestDate,
        checklist,
        photoDataUrl: photoPayload?.dataUrl,
        aiPreGrade,
        syncStatus: asDraft ? 'draft' : isOnline ? 'synced' : 'local',
        createdAt: new Date().toISOString(),
        cachedAt: new Date().toISOString(),
        isSeeded: false,
      };

      await onSaveListing(newListing, asDraft, photoPayload);
      setSelectedListingId(newListing.id);
      setSavedNotice(
        asDraft
          ? 'Draft saved on this phone (IndexedDB).'
          : isOnline
            ? 'Listing saved and synced.'
            : 'Your listing is saved on this phone. Will send when network returns.',
      );
      setPhotoPayload(undefined);
      setStep(0);
    } finally {
      setIsSaving(false);
    }
  };

  const activeListing = listings.find((l) => l.id === selectedListingId) ?? listings[0];
  const parsedOverride =
    distanceOverride.trim() !== '' && !Number.isNaN(Number(distanceOverride))
      ? Number(distanceOverride)
      : undefined;
  const rankedMatches = activeListing
    ? rankBuyersForListing(activeListing, buyerRequirements, parsedOverride)
    : [];
  const visibleMatches = rankedMatches.slice(0, visibleOfferCount);
  const bestMatch = rankedMatches[0];
  const refPrice = activeListing ? REFERENCE_PRICES[activeListing.crop] : undefined;
  const cachedTimeLabel = lastUpdatedAt
    ? new Date(lastUpdatedAt).toLocaleString([], {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Seeded';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
      {/* Left Column: 4-Step Farmer Listing Wizard */}
      <div className="lg:col-span-5 bg-white border border-[#E2DDD2] rounded-lg p-6 sm:p-7 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#E2DDD2]">
            <span className="text-xs tracking-[0.1em] uppercase text-[#8C6D46] font-medium">
              Post Crop Listing
            </span>
            <div className="flex items-center gap-1.5" aria-label="Step progress">
              {[0, 1, 2, 3].map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setStep(idx)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    step === idx
                      ? 'w-6 bg-[#143D2B]'
                      : idx < step
                        ? 'w-2 bg-[#143D2B]/40'
                        : 'w-2 bg-[#E2DDD2]'
                  }`}
                />
              ))}
            </div>
          </div>

          {savedNotice && (
            <div className="mb-4 rounded-md bg-[#F5EFE0] border border-[#D9C7A3] px-3.5 py-2.5 text-xs text-[#4A3B22] flex items-center gap-2">
              <WifiOff className="w-4 h-4 text-[#8C6D46] shrink-0" />
              {savedNotice}
            </div>
          )}

          {step === 0 && (
            <div className="space-y-5 py-1">
              <h2 className="font-editorial text-2xl font-medium text-[#1A1D1B]">
                1. Which crop are you selling?
              </h2>
              <div className="grid grid-cols-3 gap-3">
                {CROPS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setCrop(c);
                      setStep(1);
                    }}
                    className={`rounded-md border p-4 flex flex-col items-center gap-2 transition cursor-pointer ${
                      crop === c
                        ? 'border-[#143D2B] bg-[#143D2B]/[0.05]'
                        : 'border-[#E2DDD2] hover:border-[#143D2B]/60 bg-white'
                    }`}
                  >
                    <span className="text-2xl">{CROP_ICONS[c]}</span>
                    <span className="text-sm font-medium text-[#1A1D1B]">{c}</span>
                  </button>
                ))}
              </div>
              <div>
                <label className="block text-xs text-[#5A5E59] mb-1.5">{t.variety}</label>
                <input
                  type="text"
                  value={variety}
                  onChange={(e) => setVariety(e.target.value)}
                  className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-3 py-2.5 text-sm focus:border-[#143D2B] focus:outline-none"
                />
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-5 py-1">
              <h2 className="font-editorial text-2xl font-medium text-[#1A1D1B]">
                2. Quantity &amp; expected price
              </h2>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setQuantityQuintals((q) => Math.max(1, q - 10))}
                  className="w-12 h-12 rounded-md border border-[#E2DDD2] flex items-center justify-center text-[#1A1D1B] hover:bg-[#F2EFE7] cursor-pointer"
                  aria-label="Decrease 10 quintals"
                >
                  <Minus className="w-5 h-5" />
                </button>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={quantityQuintals}
                  onChange={(e) => setQuantityQuintals(Math.max(1, Number(e.target.value)))}
                  className="w-28 text-center font-editorial text-2xl font-medium rounded-md border border-[#143D2B] bg-[#FAF8F4] py-2.5"
                />
                <button
                  type="button"
                  onClick={() => setQuantityQuintals((q) => q + 10)}
                  className="w-12 h-12 rounded-md border border-[#E2DDD2] flex items-center justify-center text-[#1A1D1B] hover:bg-[#F2EFE7] cursor-pointer"
                  aria-label="Increase 10 quintals"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
              <div className="flex justify-center gap-2">
                {[25, 50, 100, 200].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setQuantityQuintals(preset)}
                    className="px-3 py-1.5 rounded border border-[#E2DDD2] bg-[#FAF8F4] hover:bg-[#F2EFE7] text-xs font-medium text-[#1A1D1B] cursor-pointer"
                  >
                    {preset} Q
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs text-[#5A5E59] mb-1">Expected Price (₹/Q)</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={expectedPrice}
                    onChange={(e) => setExpectedPrice(Number(e.target.value))}
                    className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#5A5E59] mb-1">Harvest Date</label>
                  <input
                    type="date"
                    value={harvestDate}
                    onChange={(e) => setHarvestDate(e.target.value)}
                    className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-3 py-2 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 py-1">
              <h2 className="font-editorial text-2xl font-medium text-[#1A1D1B]">
                3. District &amp; village
              </h2>
              <div>
                <label className="block text-xs text-[#5A5E59] mb-1">{t.district}</label>
                <select
                  value={district}
                  onChange={(e) => {
                    const nextDist = e.target.value;
                    setDistrict(nextDist);
                    setVillage(BIHAR_VILLAGES[nextDist]?.[0] ?? 'Main Block');
                  }}
                  className="w-full rounded-md border border-[#E2DDD2] px-3 py-2.5 text-sm bg-[#FAF8F4]"
                >
                  {BIHAR_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#5A5E59] mb-1">Village / Block</label>
                <select
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  className="w-full rounded-md border border-[#E2DDD2] px-3 py-2.5 text-sm bg-[#FAF8F4]"
                >
                  {(BIHAR_VILLAGES[district] ?? ['Main Block']).map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#5A5E59] mb-1">
                  FPO / Farmer Name (Optional)
                </label>
                <input
                  type="text"
                  value={sellerName}
                  onChange={(e) => setSellerName(e.target.value)}
                  placeholder={`${village}, ${district} FPO`}
                  className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 py-1">
              <h2 className="font-editorial text-2xl font-medium text-[#1A1D1B]">
                4. Photo &amp; moisture (optional)
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#5A5E59] mb-1">
                    {t.moistureLabel}
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    value={checklist.moisturePct}
                    onChange={(e) =>
                      setChecklist({ ...checklist, moisturePct: Number(e.target.value) })
                    }
                    className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#5A5E59] mb-1">{t.brokenLabel}</label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    value={checklist.brokenPct}
                    onChange={(e) =>
                      setChecklist({ ...checklist, brokenPct: Number(e.target.value) })
                    }
                    className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {listingWarnings.length > 0 && (
                <div className="rounded-md border border-[#C59B95] bg-[#FDF6F5] p-3 space-y-1">
                  {listingWarnings.map((w, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-[#6B2D26]">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}

              <label className="flex items-center justify-center gap-2 rounded-md border border-dashed border-[#8C6D46] bg-[#FAF8F4] px-3 py-3 text-xs font-medium text-[#1A1D1B] cursor-pointer hover:bg-[#F2EFE7]">
                <Camera className="w-4 h-4 text-[#143D2B]" />
                <span>
                  {photoPayload
                    ? `Compressed ${photoPayload.mimeType.split('/')[1].toUpperCase()} (${photoPayload.sizeKb} KB)`
                    : t.uploadPhoto}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>

              {photoPayload && (
                <img
                  src={photoPayload.dataUrl}
                  alt="Compressed crop preview"
                  loading="lazy"
                  className="h-24 w-full object-cover rounded-md border border-[#E2DDD2]"
                />
              )}

              {isEvaluatingAI && (
                <div className="rounded-md border border-[#E2DDD2] bg-[#F2EFE7] p-3 text-xs text-[#5A5E59]">
                  Running AI photo pre-grade estimate...
                </div>
              )}

              {aiPreview && !isEvaluatingAI && (
                <div className="rounded-md border border-[#D9C7A3] bg-[#F5EFE0] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#1A1D1B]">
                      AI estimate, confirm at inspection: <strong>{aiPreview.gradeRange}</strong>
                    </span>
                    <span className="text-[11px] text-[#8C6D46] capitalize">
                      Confidence: {aiPreview.confidenceLabel ?? 'medium'}
                    </span>
                  </div>
                  {aiPreview.needsRetake && (
                    <div className="rounded bg-[#FDF6F5] border border-[#C59B95] px-2.5 py-1.5 text-xs text-[#8C2D19]">
                      Photo quality is {aiPreview.photoQuality ?? 'poor'}. Please retake in brighter
                      daylight or select grade manually below.
                    </div>
                  )}
                  {aiPreview.fallbackMessage && (
                    <div className="text-xs text-[#6B2D26]">{aiPreview.fallbackMessage}</div>
                  )}
                  <ul className="text-xs text-[#5A5E59] list-disc pl-4 space-y-0.5">
                    {aiPreview.reasons.map((r, idx) => (
                      <li key={idx}>{r}</li>
                    ))}
                  </ul>
                  {(() => {
                    const topBuyer = buyerRequirements.find((b) => b.crop === crop);
                    const rulePrice = topBuyer?.gradePrices[manualGrade];
                    const mismatch = manualGrade !== aiPreview.primaryGrade;
                    return (
                      <div className="pt-1.5 border-t border-[#D9C7A3] text-xs space-y-1">
                        {rulePrice && (
                          <div className="text-[#143D2B] font-medium">
                            Grade {manualGrade} rule price (top {crop} buyer): ₹{rulePrice}/Q
                          </div>
                        )}
                        {mismatch && (
                          <div className="text-[#8C2D19]">
                            Mismatch flagged: Your selected Grade {manualGrade} differs from AI
                            estimate ({aiPreview.gradeRange}). Final grade is set at inspection.
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              )}

              <div className="rounded-md border border-[#E2DDD2] bg-[#FAF8F4] p-3 space-y-2">
                <label className="flex items-center gap-2 text-xs text-[#1A1D1B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={skipAI}
                    onChange={(e) => setSkipAI(e.target.checked)}
                    className="rounded"
                  />
                  Skip AI pre-grade &amp; enter grade manually
                </label>
                <div className="flex gap-2">
                  {(['A', 'B'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setManualGrade(g)}
                      className={`flex-1 py-1.5 rounded text-xs font-medium border cursor-pointer ${
                        manualGrade === g
                          ? 'bg-[#143D2B] text-white border-[#143D2B]'
                          : 'bg-white text-[#1A1D1B] border-[#E2DDD2]'
                      }`}
                    >
                      Grade {g} {aiPreview && aiPreview.primaryGrade === g ? '(AI Pre-filled)' : ''}
                    </button>
                  ))}
                </div>
              </div>

              <p className="text-xs text-[#5A5E59] leading-relaxed">{t.kvkNote}</p>
            </div>
          )}
        </div>

        <div className="pt-6 mt-6 border-t border-[#E2DDD2] space-y-2.5">
          <div className="flex items-center gap-2.5">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="px-4 py-3 rounded-md border border-[#E2DDD2] text-sm font-medium text-[#1A1D1B] hover:bg-[#F2EFE7] cursor-pointer"
              >
                Back
              </button>
            )}
            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-[#143D2B] hover:bg-[#0E2C1F] text-white font-medium py-3 px-4 text-sm cursor-pointer"
              >
                Next <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSave(false)}
                disabled={isSaving}
                className="flex-1 rounded-md bg-[#143D2B] hover:bg-[#0E2C1F] text-white font-medium py-3 px-4 text-sm cursor-pointer"
              >
                {isSaving ? 'Saving...' : 'Done — See Best Offer'}
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => handleSave(true)}
            disabled={isSaving}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-[#E2DDD2] hover:bg-[#F2EFE7] text-[#5A5E59] font-medium py-2 text-xs cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Save Draft Offline
          </button>
        </div>
      </div>

      {/* Right Column: Best Offer Strip + Reference Prices + My Listings + Offer Comparison */}
      <div className="lg:col-span-7 space-y-8">
        {/* Best Net Offer Highlight */}
        {bestMatch && activeListing && (
          <div className="rounded-lg bg-[#143D2B] text-white p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
            <div className="space-y-1.5">
              <div className="text-xs tracking-[0.1em] uppercase text-[#C6D6CB]">
                Best Estimated Net Payout · {activeListing.crop} ({activeListing.quantityQuintals} Q)
              </div>
              <div className="font-editorial text-3xl sm:text-4xl font-medium">
                ₹{bestMatch.payout.netPayoutPerQuintal.toLocaleString('en-IN')}/Q in hand
              </div>
              <div className="text-sm text-[#E2ECE5]">
                {bestMatch.buyerReq.buyerName} · {bestMatch.buyerReq.distanceKm} km ·{' '}
                {bestMatch.buyerReq.paymentTerms}
              </div>
              <div className="pt-1 inline-flex items-center gap-1.5 text-xs text-[#E8DFC8]">
                <Sparkles className="w-3.5 h-3.5" />
                {t.aiEstimateBadge}: {activeListing.aiPreGrade.gradeRange} (
                {activeListing.aiPreGrade.confidence}%)
              </div>
            </div>
            <button
              type="button"
              onClick={() => onCreateContract(activeListing, bestMatch.buyerReq, 'visit')}
              className="rounded-md bg-[#FAF8F4] hover:bg-[#F2EFE7] text-[#143D2B] font-medium px-5 py-3 text-sm transition cursor-pointer shrink-0"
            >
              {t.requestVisit} →
            </button>
          </div>
        )}

        {/* Deferred Photo Uploads */}
        {pendingPhotos.length > 0 && (
          <div className="border-t border-[#E2DDD2] pt-5 space-y-3">
            <h3 className="font-editorial text-lg font-medium text-[#1A1D1B]">
              Pending Photo Uploads
            </h3>
            <div className="divide-y divide-[#E2DDD2] border border-[#E2DDD2] rounded-md bg-white">
              {pendingPhotos.map((ph) => (
                <div key={ph.id} className="flex items-center gap-3 p-3 text-xs">
                  <img
                    src={ph.dataUrl}
                    alt="Queued crop"
                    loading="lazy"
                    className="w-12 h-12 rounded object-cover border border-[#E2DDD2] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[#1A1D1B]">
                        {ph.sizeKb} KB ({ph.mimeType.split('/')[1].toUpperCase()})
                      </span>
                      <span className="text-[#5A5E59]">
                        {ph.uploadStatus} ({ph.progressPct}%)
                      </span>
                    </div>
                    <div className="w-full h-1 bg-[#F2EFE7] rounded-full mt-1.5 overflow-hidden">
                      <div
                        className={`h-full ${
                          ph.uploadStatus === 'failed' ? 'bg-[#8C2D19]' : 'bg-[#143D2B]'
                        }`}
                        style={{ width: `${ph.progressPct}%` }}
                      />
                    </div>
                    {ph.lastError && (
                      <div className="text-[11px] text-[#8C2D19] mt-1">{ph.lastError}</div>
                    )}
                  </div>
                  {ph.uploadStatus === 'failed' && (
                    <button
                      type="button"
                      onClick={() => onRetryPhoto(ph.id)}
                      className="inline-flex items-center gap-1 rounded border border-[#8C2D19] text-[#8C2D19] px-2.5 py-1 text-xs font-medium cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Retry
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* My Crop Listings */}
        <div className="space-y-3">
          <h3 className="font-editorial text-xl font-medium text-[#1A1D1B]">
            My Crop Listings
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {listings.map((lst) => {
              const selected = lst.id === activeListing?.id;
              const syncLabel =
                lst.syncStatus === 'draft'
                  ? 'Draft'
                  : lst.syncStatus === 'local'
                    ? 'Saved on Phone'
                    : lst.isSeeded
                      ? t.seededBadge
                      : 'Synced';
              return (
                <button
                  key={lst.id}
                  type="button"
                  onClick={() => setSelectedListingId(lst.id)}
                  className={`text-left rounded-md border p-4 transition cursor-pointer ${
                    selected
                      ? 'border-[#143D2B] bg-white ring-1 ring-[#143D2B]'
                      : 'border-[#E2DDD2] bg-[#FAF8F4] hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-sm font-medium text-[#1A1D1B]">
                      {CROP_ICONS[lst.crop]} {lst.crop} · {lst.quantityQuintals} Q
                    </span>
                    <span className="text-[11px] text-[#8C6D46] font-medium">{syncLabel}</span>
                  </div>
                  <div className="text-xs text-[#5A5E59] truncate">{lst.sellerName}</div>
                  <div className="flex items-center justify-between mt-2 text-xs text-[#5A5E59]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {lst.district}
                    </span>
                    <span>{lst.aiPreGrade.gradeRange}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Market Reference Prices */}
        {refPrice && (
          <div className="rounded-md border border-[#E2DDD2] bg-[#F2EFE7] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs tracking-[0.1em] uppercase text-[#8C6D46] font-medium">
                Market Reference Prices · {refPrice.crop} ({t.seededBadge})
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-[#5A5E59]">
                <Clock className="w-3.5 h-3.5" />
                Last updated: {cachedTimeLabel}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-1 border-t border-[#E2DDD2]">
              <div>
                <div className="text-xs text-[#5A5E59]">{t.mspLabel}</div>
                <div className="font-editorial text-2xl font-medium text-[#1A1D1B]">
                  ₹{refPrice.mspPerQuintal}
                  <span className="text-sm font-sans text-[#5A5E59]">{t.perQuintal}</span>
                </div>
                <div className="text-xs text-[#5A5E59] mt-0.5">
                  {refPrice.mspSource} · {refPrice.mspDate}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#5A5E59]">{t.marketRangeLabel}</div>
                <div className="font-editorial text-2xl font-medium text-[#1A1D1B]">
                  ₹{refPrice.biharMarketRange[0]}–₹{refPrice.biharMarketRange[1]}
                  <span className="text-sm font-sans text-[#5A5E59]">{t.perQuintal}</span>
                </div>
                <div className="text-xs text-[#5A5E59] mt-0.5">
                  {refPrice.marketSource} · {refPrice.marketDate}
                </div>
              </div>
            </div>
            {!isOnline && (
              <p className="text-xs text-[#8C6D46]">
                Offline cache: Cached prices and offers may have changed since last update.
              </p>
            )}
          </div>
        )}

        {/* Offer Comparison List */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 border-b border-[#E2DDD2] pb-3">
            <div>
              <h3 className="font-editorial text-xl font-medium text-[#1A1D1B]">
                Available Buyer Offers (Ranked by Net Payout)
              </h3>
              <p className="text-xs text-[#5A5E59]">
                Cached: {cachedTimeLabel} {!isOnline && '· Offline: offers may have changed'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-[#5A5E59]">Distance (km):</label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={300}
                value={distanceOverride}
                onChange={(e) => setDistanceOverride(e.target.value)}
                placeholder="auto"
                className="w-20 rounded-md border border-[#E2DDD2] bg-white px-2.5 py-1 text-xs"
              />
            </div>
          </div>

          {rankedMatches.length === 0 ? (
            <p className="text-sm text-[#5A5E59] py-4">{t.noMatches}</p>
          ) : (
            <div className="divide-y divide-[#E2DDD2] border border-[#E2DDD2] rounded-lg bg-white">
              {visibleMatches.map((match) => {
                const { buyerReq, payout } = match;
                const signalText =
                  payout.signal === 'good'
                    ? 'Good Net Offer'
                    : payout.signal === 'fair'
                      ? 'Fair Net Offer'
                      : 'Low Net Offer';
                const signalColor =
                  payout.signal === 'good'
                    ? 'text-[#143D2B] bg-[#EDF2EE]'
                    : payout.signal === 'fair'
                      ? 'text-[#8C6D46] bg-[#F5EFE0]'
                      : 'text-[#8C2D19] bg-[#FDF6F5]';

                return (
                  <div key={buyerReq.id} className="p-5 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-medium text-[#5A5E59]">
                            Net Rank #{match.netRank}
                          </span>
                          {match.headlineRank !== match.netRank && (
                            <span className="text-xs text-[#8C6D46]">
                              (Headline Rank #{match.headlineRank})
                            </span>
                          )}
                        </div>
                        <h4 className="font-editorial text-xl font-medium text-[#1A1D1B] mt-0.5">
                          {buyerReq.buyerName}
                        </h4>
                        <div className="text-xs text-[#5A5E59] mt-0.5">
                          {buyerReq.district} · {buyerReq.distanceKm} km · {buyerReq.paymentTerms} ·
                          Mandi Fee {buyerReq.mandiFeePct}%
                        </div>
                      </div>

                      <span className={`text-xs font-medium px-2.5 py-1 rounded ${signalColor}`}>
                        {signalText}
                      </span>
                    </div>

                    {/* Clear Deductions & Net Payout Breakdown */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-3 border-y border-[#E2DDD2] text-sm">
                      <div>
                        <div className="text-xs text-[#5A5E59]">Quoted Grade Price</div>
                        <div className="font-medium text-[#1A1D1B]">₹{payout.headlinePrice}/Q</div>
                      </div>
                      <div>
                        <div className="text-xs text-[#5A5E59]">Transport &amp; Fees</div>
                        <div className="font-medium text-[#8C2D19]">
                          -₹{payout.transportDeduction + payout.mandiFeeDeduction + payout.creditCostDeduction}/Q
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-[#5A5E59]">Estimated Net Payout</div>
                        <div className="font-semibold text-[#143D2B]">
                          ₹{payout.netPayoutPerQuintal}/Q
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-[#5A5E59]">Total ({activeListing?.quantityQuintals} Q)</div>
                        <div className="font-medium text-[#1A1D1B]">
                          ₹{payout.totalNetPayout.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>

                    {/* Locked Grade Schedule */}
                    <div className="text-xs text-[#5A5E59] flex flex-wrap gap-x-5 gap-y-1">
                      <span>
                        <strong className="text-[#1A1D1B] font-medium">Grade A:</strong> ₹
                        {buyerReq.gradePrices.A}/Q
                      </span>
                      <span>
                        <strong className="text-[#1A1D1B] font-medium">Grade B:</strong> ₹
                        {buyerReq.gradePrices.B}/Q
                      </span>
                      <span>
                        <strong className="text-[#1A1D1B] font-medium">Floor:</strong> ₹
                        {buyerReq.floorPrice}/Q ({buyerReq.floorRule})
                      </span>
                    </div>

                    {activeListing && (
                      <div className="flex flex-wrap gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => onCreateContract(activeListing, buyerReq, 'sample')}
                          className="flex-1 min-w-[140px] rounded-md border border-[#143D2B] text-[#143D2B] hover:bg-[#F2EFE7] font-medium py-2.5 px-4 text-xs transition cursor-pointer"
                        >
                          {t.requestSample}
                        </button>
                        <button
                          type="button"
                          onClick={() => onCreateContract(activeListing, buyerReq, 'visit')}
                          className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 rounded-md bg-[#143D2B] hover:bg-[#0E2C1F] text-white font-medium py-2.5 px-4 text-xs transition cursor-pointer"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          {t.requestVisit}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}

              {rankedMatches.length > visibleOfferCount && (
                <div className="p-4 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleOfferCount((c) => c + 3)}
                    className="text-xs font-medium text-[#143D2B] underline underline-offset-4 cursor-pointer"
                  >
                    Show more offers ({rankedMatches.length - visibleOfferCount} remaining)
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
