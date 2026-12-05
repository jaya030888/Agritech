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
  Language,
  PendingPhoto,
  QualityChecklist,
} from '../types';

interface SellTabProps {
  t: Record<string, string>;
  lang: Language;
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
  lang,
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
      setSavedNotice('Could not read that photo. You can try another image or continue without a photo.');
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
          ? lang === 'hi'
            ? 'ड्राफ्ट इस फ़ोन में सहेज लिया गया।'
            : 'Draft saved on this phone.'
          : isOnline
            ? lang === 'hi'
              ? 'फसल सहेज ली गई। नीचे सबसे अच्छा दाम देखें।'
              : 'Crop saved. The best price is below.'
            : lang === 'hi'
              ? 'फसल इस फ़ोन में है। नेटवर्क आने पर भेज दी जाएगी।'
              : 'Saved on this phone. It will send when the network returns.',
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
    : 'just now';

  const hi = lang === 'hi';
  const cropName = (value: CropType) =>
    hi ? (value === 'Paddy' ? 'धान' : value === 'Wheat' ? 'गेहूँ' : 'मक्का') : value;
  const stepLabels = hi
    ? ['फसल', 'मात्रा', 'जगह', 'फोटो']
    : ['Crop', 'Quantity', 'Place', 'Photo'];

  return (
    <div className="space-y-6">
      {bestMatch && activeListing && (
        <section className="rounded-2xl bg-[#143D2B] text-white p-5 sm:p-6 space-y-4">
          <div>
            <p className="text-sm font-semibold text-[#D7E6DC]">
              {hi ? 'अभी सबसे अच्छा दाम' : 'Best money right now'} · {cropName(activeListing.crop)} ·{' '}
              {activeListing.quantityQuintals} {hi ? 'क्विंटल' : 'quintals'}
            </p>
            <p className="money text-4xl sm:text-5xl font-semibold mt-1">
              ₹{bestMatch.payout.netPayoutPerQuintal.toLocaleString('en-IN')}
            </p>
            <p className="text-lg text-[#E7F0EA]">
              {hi ? 'प्रति क्विंटल, हाथ में' : 'per quintal, in your hand'}
            </p>
            <p className="mt-2 text-base text-[#D7E6DC]">
              {bestMatch.buyerReq.buyerName} · {bestMatch.buyerReq.distanceKm} km ·{' '}
              {bestMatch.buyerReq.paymentTerms}
            </p>
            <p className="mt-2 text-base font-semibold">
              {hi ? 'पूरे लॉट पर' : 'For the full lot'}: ₹
              {bestMatch.payout.totalNetPayout.toLocaleString('en-IN')}
            </p>
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-[#E8DFC8]">
              <Sparkles className="w-4 h-4" />
              {t.aiEstimateBadge}: {activeListing.aiPreGrade.gradeRange}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onCreateContract(activeListing, bestMatch.buyerReq, 'visit')}
            className="w-full min-h-[3.25rem] rounded-xl bg-white text-[#143D2B] text-lg font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Truck className="w-5 h-5" />
            {hi ? 'खेत पर बुलाएँ' : 'Ask them to visit'}
          </button>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <section className="lg:col-span-5 bg-white border border-[#D9D3C7] rounded-2xl p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="text-2xl font-semibold text-[#1A1D1B]">
            {hi ? 'फसल बेचें' : 'Sell your crop'}
          </h2>
          <span className="text-sm font-semibold text-[#143D2B]">
            {step + 1} / 4
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5 mb-5">
          {stepLabels.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(idx)}
              className={`min-h-12 rounded-xl text-sm font-semibold cursor-pointer ${
                step === idx
                  ? 'bg-[#143D2B] text-white'
                  : idx < step
                    ? 'bg-[#EDF2EE] text-[#143D2B]'
                    : 'bg-[#F4F1EA] text-[#5C624F]'
              }`}
            >
              {idx + 1}. {label}
            </button>
          ))}
        </div>

        {savedNotice && (
          <div className="mb-4 rounded-xl bg-[#EDF2EE] border border-[#C6D6CB] px-4 py-3 text-base text-[#143D2B] flex items-start gap-2">
            <WifiOff className="w-5 h-5 shrink-0 mt-0.5" />
            {savedNotice}
          </div>
        )}

        {step === 0 && (
          <div className="space-y-4">
            <h3 className="text-xl font-semibold">
              {hi ? 'कौन सी फसल बेच रहे हैं?' : 'Which crop are you selling?'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {CROPS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setCrop(c);
                    setStep(1);
                  }}
                  className={`min-h-24 rounded-2xl border-2 p-4 flex sm:flex-col items-center justify-center gap-2 cursor-pointer ${
                    crop === c
                      ? 'border-[#143D2B] bg-[#EDF2EE]'
                      : 'border-[#D9D3C7] bg-white'
                  }`}
                >
                  <span className="text-4xl">{CROP_ICONS[c]}</span>
                  <span className="text-lg font-semibold">{cropName(c)}</span>
                </button>
              ))}
            </div>
            <label className="block">
              <span className="block text-base font-medium mb-1.5">{t.variety}</span>
              <input
                type="text"
                value={variety}
                onChange={(e) => setVariety(e.target.value)}
                className="field"
              />
            </label>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h3 className="text-xl font-semibold">
              {hi ? 'कितना अनाज है, और आप कितना चाहते हैं?' : 'How much grain, and what price do you want?'}
            </h3>
            <p className="text-base text-[#3E433C]">
              {hi ? '1 क्विंटल = 100 किलो' : '1 quintal = 100 kg'}
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setQuantityQuintals((q) => Math.max(1, q - 10))}
                className="w-14 h-14 rounded-2xl border-2 border-[#D9D3C7] bg-white grid place-items-center cursor-pointer"
                aria-label={hi ? '10 क्विंटल कम करें' : 'Decrease by 10 quintals'}
              >
                <Minus className="w-6 h-6" />
              </button>
              <div className="text-center min-w-28">
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={quantityQuintals}
                  onChange={(e) => setQuantityQuintals(Math.max(1, Number(e.target.value)))}
                  className="money w-full text-center text-4xl font-semibold bg-transparent border-0 focus:outline-none"
                />
                <div className="text-sm text-[#3E433C]">{hi ? 'क्विंटल' : 'quintals'}</div>
              </div>
              <button
                type="button"
                onClick={() => setQuantityQuintals((q) => q + 10)}
                className="w-14 h-14 rounded-2xl border-2 border-[#D9D3C7] bg-white grid place-items-center cursor-pointer"
                aria-label={hi ? '10 क्विंटल बढ़ाएँ' : 'Increase by 10 quintals'}
              >
                <Plus className="w-6 h-6" />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[25, 50, 100, 200].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setQuantityQuintals(preset)}
                  className={`min-h-12 rounded-xl text-base font-semibold cursor-pointer ${
                    quantityQuintals === preset
                      ? 'bg-[#143D2B] text-white'
                      : 'bg-[#F4F1EA] text-[#1A1D1B]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <label className="block">
              <span className="block text-base font-medium mb-1.5">
                {hi ? 'आपका अपेक्षित दाम (₹ / क्विंटल)' : 'Price you hope for (₹ / quintal)'}
              </span>
              <input
                type="number"
                inputMode="numeric"
                value={expectedPrice}
                onChange={(e) => setExpectedPrice(Number(e.target.value))}
                className="field money text-xl font-semibold"
              />
            </label>
            <label className="block">
              <span className="block text-base font-medium mb-1.5">
                {hi ? 'कटाई की तारीख' : 'Harvest date'}
              </span>
              <input
                type="date"
                value={harvestDate}
                onChange={(e) => setHarvestDate(e.target.value)}
                className="field"
              />
            </label>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h3 className="text-xl font-semibold">
              {hi ? 'अनाज कहाँ है?' : 'Where is the grain?'}
            </h3>
            <label className="block">
              <span className="block text-base font-medium mb-1.5">{t.district}</span>
              <select
                value={district}
                onChange={(e) => {
                  const nextDist = e.target.value;
                  setDistrict(nextDist);
                  setVillage(BIHAR_VILLAGES[nextDist]?.[0] ?? 'Main Block');
                }}
                className="field"
              >
                {BIHAR_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="block text-base font-medium mb-1.5">
                {hi ? 'गाँव या प्रखंड' : 'Village or block'}
              </span>
              <select
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="field"
              >
                {(BIHAR_VILLAGES[district] ?? ['Main Block']).map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="block text-base font-medium mb-1.5">
                {hi ? 'आपका नाम या FPO (जरूरी नहीं)' : 'Your name or FPO (optional)'}
              </span>
              <input
                type="text"
                value={sellerName}
                onChange={(e) => setSellerName(e.target.value)}
                placeholder={`${village}, ${district}`}
                className="field"
              />
            </label>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h3 className="text-xl font-semibold">
              {hi ? 'नमी और फोटो — चाहें तो छोड़ दें' : 'Moisture and photo — you can skip this'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-base font-medium mb-1.5">{t.moistureLabel}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={checklist.moisturePct}
                  onChange={(e) =>
                    setChecklist({ ...checklist, moisturePct: Number(e.target.value) })
                  }
                  className="field"
                />
              </label>
              <label className="block">
                <span className="block text-base font-medium mb-1.5">{t.brokenLabel}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  value={checklist.brokenPct}
                  onChange={(e) =>
                    setChecklist({ ...checklist, brokenPct: Number(e.target.value) })
                  }
                  className="field"
                />
              </label>
            </div>

            {listingWarnings.length > 0 && (
              <div className="rounded-xl border border-[#C59B95] bg-[#FDF6F5] p-4 space-y-2">
                {listingWarnings.map((w, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-base text-[#6B2D26]">
                    <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            <label className="flex items-center justify-center gap-2 min-h-14 rounded-2xl border-2 border-dashed border-[#8C6D46] bg-[#F4F1EA] px-4 text-base font-semibold cursor-pointer">
              <Camera className="w-5 h-5 text-[#143D2B]" />
              <span>
                {photoPayload
                  ? `${photoPayload.mimeType.split('/')[1].toUpperCase()} · ${photoPayload.sizeKb} KB`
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
                alt={hi ? 'फसल की फोटो' : 'Crop photo'}
                loading="lazy"
                className="h-40 w-full object-cover rounded-2xl border border-[#D9D3C7]"
              />
            )}

            {isEvaluatingAI && (
              <div className="rounded-xl bg-[#F4F1EA] p-4 text-base text-[#3E433C]">
                {hi ? 'फोटो देख रहे हैं… यह सिर्फ अनुमान है।' : 'Looking at the photo… this is only an estimate.'}
              </div>
            )}

            {aiPreview && !isEvaluatingAI && (
              <div className="rounded-xl border border-[#D9C7A3] bg-[#F5EFE0] p-4 space-y-2 text-base">
                <div className="font-semibold text-[#1A1D1B]">
                  {t.aiEstimateBadge}: {aiPreview.gradeRange}
                </div>
                <div className="text-[#5C624F]">
                  {hi ? 'भरोसा' : 'Confidence'}: {aiPreview.confidenceLabel ?? 'medium'}
                </div>
                {aiPreview.needsRetake && (
                  <div className="rounded-xl bg-[#FDF6F5] border border-[#C59B95] px-3 py-2 text-[#8C2D19]">
                    {hi
                      ? 'फोटो साफ नहीं है। दिन की रोशनी में दोबारा लें, या नीचे ग्रेड खुद चुनें।'
                      : 'The photo is unclear. Retake it in daylight, or pick the grade yourself below.'}
                  </div>
                )}
                {aiPreview.fallbackMessage && <div className="text-[#6B2D26]">{aiPreview.fallbackMessage}</div>}
                <ul className="text-[#3E433C] list-disc pl-5 space-y-1">
                  {aiPreview.reasons.map((r, idx) => (
                    <li key={idx}>{r}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-2xl bg-[#F4F1EA] p-4 space-y-3">
              <label className="flex items-center gap-3 text-base cursor-pointer min-h-12">
                <input
                  type="checkbox"
                  checked={skipAI}
                  onChange={(e) => setSkipAI(e.target.checked)}
                  className="w-5 h-5"
                />
                {hi ? 'अनुमान छोड़ें, ग्रेड खुद चुनें' : 'Skip the estimate and choose the grade'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['A', 'B'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setManualGrade(g)}
                    className={`min-h-12 rounded-xl text-base font-semibold cursor-pointer ${
                      manualGrade === g
                        ? 'bg-[#143D2B] text-white'
                        : 'bg-white text-[#1A1D1B] border border-[#D9D3C7]'
                    }`}
                  >
                    {hi ? 'ग्रेड' : 'Grade'} {g}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-sm text-[#3E433C]">{t.kvkNote}</p>
          </div>
        )}

        <div className="pt-5 mt-5 border-t border-[#E7E2D6] space-y-2">
          <div className="flex gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                className="btn-secondary w-28 shrink-0"
              >
                {hi ? 'पीछे' : 'Back'}
              </button>
            )}
            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="btn-primary flex-1 w-auto"
              >
                {hi ? 'आगे' : 'Next'} <ArrowRight className="w-5 h-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSave(false)}
                disabled={isSaving}
                className="btn-primary"
              >
                {isSaving
                  ? hi
                    ? 'सहेज रहे हैं…'
                    : 'Saving…'
                  : hi
                    ? 'सबसे अच्छा दाम देखें'
                    : 'See the best price'}
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => handleSave(true)}
            disabled={isSaving}
            className="w-full min-h-12 inline-flex items-center justify-center gap-2 rounded-xl text-base font-semibold text-[#3E433C] cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {hi ? 'बाद के लिए फ़ोन में रखें' : 'Save on this phone for later'}
          </button>
        </div>
      </section>

      <div className="lg:col-span-7 space-y-5">
        {pendingPhotos.length > 0 && (
          <section className="space-y-3">
            <h3 className="text-xl font-semibold">{hi ? 'फोटो भेजी नहीं गई' : 'Photos not sent yet'}</h3>
            <div className="space-y-2">
              {pendingPhotos.map((ph) => (
                <div key={ph.id} className="flex items-center gap-3 rounded-2xl bg-white border border-[#D9D3C7] p-3">
                  <img
                    src={ph.dataUrl}
                    alt=""
                    loading="lazy"
                    className="w-16 h-16 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 text-base">
                      <span className="font-semibold">{ph.sizeKb} KB</span>
                      <span>{ph.uploadStatus} · {ph.progressPct}%</span>
                    </div>
                    <div className="w-full h-2 bg-[#F4F1EA] rounded-full mt-2 overflow-hidden">
                      <div
                        className={`h-full ${ph.uploadStatus === 'failed' ? 'bg-[#8C2D19]' : 'bg-[#143D2B]'}`}
                        style={{ width: `${ph.progressPct}%` }}
                      />
                    </div>
                    {ph.lastError && <div className="text-sm text-[#8C2D19] mt-1">{ph.lastError}</div>}
                  </div>
                  {ph.uploadStatus === 'failed' && (
                    <button
                      type="button"
                      onClick={() => onRetryPhoto(ph.id)}
                      className="min-h-12 px-3 rounded-xl border-2 border-[#8C2D19] text-[#8C2D19] text-base font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                      {hi ? 'फिर कोशिश' : 'Retry'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="space-y-3">
          <h3 className="text-xl font-semibold">{hi ? 'आपकी फसलें' : 'Your crops'}</h3>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {listings.map((lst) => {
              const selected = lst.id === activeListing?.id;
              const syncLabel =
                lst.syncStatus === 'draft'
                  ? hi
                    ? 'ड्राफ्ट'
                    : 'Draft'
                  : lst.syncStatus === 'local'
                    ? hi
                      ? 'फ़ोन में'
                      : 'On phone'
                    : lst.isSeeded
                      ? t.seededBadge
                      : hi
                        ? 'भेजी गई'
                        : 'Sent';
              return (
                <button
                  key={lst.id}
                  type="button"
                  onClick={() => setSelectedListingId(lst.id)}
                  className={`shrink-0 text-left rounded-2xl border-2 p-4 min-w-44 min-h-24 cursor-pointer ${
                    selected ? 'border-[#143D2B] bg-white' : 'border-transparent bg-[#EFEADF]'
                  }`}
                >
                  <div className="text-lg font-semibold">
                    {CROP_ICONS[lst.crop]} {cropName(lst.crop)}
                  </div>
                  <div className="text-base">{lst.quantityQuintals} {hi ? 'क्विंटल' : 'qtl'}</div>
                  <div className="text-sm text-[#3E433C] mt-1 inline-flex items-center gap-1">
                    <MapPin className="w-4 h-4" /> {lst.district} · {syncLabel}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {refPrice && (
          <section className="rounded-2xl bg-[#EFEADF] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 text-sm text-[#3E433C]">
              <span className="font-semibold">
                {hi ? 'सरकारी और मंडी दाम' : 'Government and market price'} · {t.seededBadge}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {cachedTimeLabel}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl bg-white p-4">
                <div className="text-sm text-[#3E433C]">{t.mspLabel}</div>
                <div className="money text-3xl font-semibold">₹{refPrice.mspPerQuintal}</div>
                <div className="text-sm text-[#5C624F] mt-1">
                  {refPrice.mspSource} · {refPrice.mspDate}
                </div>
              </div>
              <div className="rounded-xl bg-white p-4">
                <div className="text-sm text-[#3E433C]">{t.marketRangeLabel}</div>
                <div className="money text-3xl font-semibold">
                  ₹{refPrice.biharMarketRange[0]}–{refPrice.biharMarketRange[1]}
                </div>
                <div className="text-sm text-[#5C624F] mt-1">
                  {refPrice.marketSource} · {refPrice.marketDate}
                </div>
              </div>
            </div>
            {!isOnline && (
              <p className="text-sm text-[#8C6D46]">
                {hi
                  ? 'नेटवर्क नहीं है। ये दाम आखिरी बार सहेजे गए आंकड़े हैं।'
                  : 'No network. These are the last prices saved on this phone.'}
              </p>
            )}
          </section>
        )}

        <section className="space-y-3">
          <div className="flex flex-col gap-3">
            <h3 className="text-xl font-semibold">
              {hi ? 'खरीदारों के दाम — हाथ के पैसे के हिसाब से' : 'Buyer prices, ranked by money in hand'}
            </h3>
            <label className="block">
              <span className="block text-base font-medium mb-1.5">
                {hi ? 'खरीदार कितने किलोमीटर दूर है?' : 'How many kilometres is the buyer?'}
              </span>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={300}
                value={distanceOverride}
                onChange={(e) => setDistanceOverride(e.target.value)}
                placeholder={hi ? 'खाली छोड़ें तो उनका दिया हुआ फ़ासला' : 'Leave empty to use their distance'}
                className="field"
              />
            </label>
          </div>

          {rankedMatches.length === 0 ? (
            <p className="text-base text-[#3E433C] py-4">{t.noMatches}</p>
          ) : (
            <div className="space-y-3">
              {visibleMatches.map((match) => {
                const { buyerReq, payout } = match;
                const cuts =
                  payout.transportDeduction + payout.mandiFeeDeduction + payout.creditCostDeduction;
                const signalText =
                  payout.signal === 'good'
                    ? hi
                      ? 'अच्छा दाम'
                      : 'Good price'
                    : payout.signal === 'fair'
                      ? hi
                        ? 'ठीक-ठाक'
                        : 'Fair price'
                      : hi
                        ? 'कम दाम'
                        : 'Low price';
                const signalColor =
                  payout.signal === 'good'
                    ? 'bg-[#EDF2EE] text-[#143D2B]'
                    : payout.signal === 'fair'
                      ? 'bg-[#F5EFE0] text-[#8C6D46]'
                      : 'bg-[#FDF6F5] text-[#8C2D19]';

                return (
                  <article key={buyerReq.id} className="rounded-2xl bg-white border border-[#D9D3C7] p-4 sm:p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-[#5C624F]">
                          #{match.netRank}
                          {match.headlineRank !== match.netRank &&
                            ` · ${hi ? 'लिखा दाम' : 'written price'} #${match.headlineRank}`}
                        </div>
                        <h4 className="text-xl font-semibold">{buyerReq.buyerName}</h4>
                        <p className="text-base text-[#3E433C]">
                          {buyerReq.district} · {buyerReq.distanceKm} km · {buyerReq.paymentTerms}
                        </p>
                      </div>
                      <span className={`shrink-0 text-sm font-semibold px-3 py-1.5 rounded-full ${signalColor}`}>
                        {signalText}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-[#143D2B] text-white p-4 col-span-2 sm:col-span-1">
                        <div className="text-sm text-[#D7E6DC]">{hi ? 'हाथ में / क्विंटल' : 'In hand / quintal'}</div>
                        <div className="money text-3xl font-semibold">₹{payout.netPayoutPerQuintal}</div>
                      </div>
                      <div className="rounded-xl bg-[#F4F1EA] p-4">
                        <div className="text-sm text-[#3E433C]">
                          {hi ? `पूरे ${activeListing?.quantityQuintals} क्विंटल` : `Full ${activeListing?.quantityQuintals} qtl`}
                        </div>
                        <div className="money text-2xl font-semibold">
                          ₹{payout.totalNetPayout.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>
                    <p className="text-base text-[#3E433C]">
                      {hi ? 'लिखा दाम' : 'Written'} ₹{payout.headlinePrice}
                      {' · '}
                      {hi ? 'भाड़ा, शुल्क और इंतज़ार' : 'Transport, fee, and wait'} −₹{cuts}
                    </p>

                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl bg-[#F4F1EA] py-2">
                        <div className="text-sm text-[#3E433C]">A</div>
                        <div className="font-semibold">₹{buyerReq.gradePrices.A}</div>
                      </div>
                      <div className="rounded-xl bg-[#F4F1EA] py-2">
                        <div className="text-sm text-[#3E433C]">B</div>
                        <div className="font-semibold">₹{buyerReq.gradePrices.B}</div>
                      </div>
                      <div className="rounded-xl bg-[#FDF6F5] py-2">
                        <div className="text-sm text-[#3E433C]">{hi ? 'न्यूनतम' : 'Floor'}</div>
                        <div className="font-semibold text-[#8C2D19]">₹{buyerReq.floorPrice}</div>
                      </div>
                    </div>

                    {activeListing && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => onCreateContract(activeListing, buyerReq, 'sample')}
                          className="btn-secondary"
                        >
                          {hi ? 'नमूना भेजें' : 'Send a sample'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onCreateContract(activeListing, buyerReq, 'visit')}
                          className="btn-primary"
                        >
                          <Truck className="w-5 h-5" />
                          {hi ? 'खेत पर बुलाएँ' : 'Ask for a visit'}
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}

              {rankedMatches.length > visibleOfferCount && (
                <button
                  type="button"
                  onClick={() => setVisibleOfferCount((c) => c + 3)}
                  className="btn-secondary"
                >
                  {hi
                    ? `और ऑफ़र देखें (${rankedMatches.length - visibleOfferCount})`
                    : `Show more offers (${rankedMatches.length - visibleOfferCount})`}
                </button>
              )}
            </div>
          )}
        </section>
      </div>
      </div>
    </div>
  );
};
