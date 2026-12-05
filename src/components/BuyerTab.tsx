import React, { useState } from 'react';
import { BIHAR_DISTRICTS, CROPS } from '../data/seedData';
import { validateBuyerRequirementWarnings } from '../services/matching';
import type { BuyerRequirement, CropType, Language, PaymentTermType } from '../types';
import { GradeScheduleBar } from './ui/GradeScheduleBar';
import { WarningBanner } from './ui/WarningBanner';

interface BuyerTabProps {
  t: Record<string, string>;
  lang: Language;
  requirements: BuyerRequirement[];
  onAddRequirement: (req: BuyerRequirement) => void;
}

const CROP_ICONS: Record<CropType, string> = {
  Paddy: '🌾',
  Wheat: '🌿',
  Maize: '🌽',
};

export const BuyerTab: React.FC<BuyerTabProps> = ({ t, lang, requirements, onAddRequirement }) => {
  const hi = lang === 'hi';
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
  const [saved, setSaved] = useState(false);

  const creditCostPct =
    paymentTerms === 'Immediate UPI/Cash' ? 0 : paymentTerms === '7-Day Credit' ? 1.5 : 3.0;

  const warnings = validateBuyerRequirementWarnings(crop, { A: priceA, B: priceB }, floorPrice);

  const cropName = (value: CropType) =>
    hi ? (value === 'Paddy' ? 'धान' : value === 'Wheat' ? 'गेहूँ' : 'मक्का') : value;

  const buyerTypes: BuyerRequirement['buyerType'][] = ['Rice Mill', 'Private Mandi', 'Bulk Trader'];
  const buyerTypeLabel = (value: BuyerRequirement['buyerType']) => {
    if (!hi) return value;
    if (value === 'Rice Mill') return 'राइस मिल';
    if (value === 'Private Mandi') return 'प्राइवेट मंडी';
    return 'थोक व्यापारी';
  };

  const payments: { value: PaymentTermType; label: string }[] = [
    { value: 'Immediate UPI/Cash', label: hi ? 'तुरंत UPI / नकद' : 'Pay now (UPI or cash)' },
    { value: '7-Day Credit', label: hi ? '7 दिन बाद' : 'Pay in 7 days' },
    { value: '15-Day Credit', label: hi ? '15 दिन बाद' : 'Pay in 15 days' },
  ];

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
    setSaved(true);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 bg-white border border-[#D9D3C7] rounded-2xl p-4 sm:p-6 space-y-5"
      >
        <div>
          <h2 className="text-2xl font-semibold text-[#1A1D1B]">
            {hi ? 'खरीद का दाम लिखें' : 'Write the price you will pay'}
          </h2>
          <p className="mt-1 text-base text-[#3E433C]">
            {hi
              ? 'जांच से पहले ग्रेड A, ग्रेड B और सबसे कम दाम लॉक हो जाता है। बाद में मोलभाव नहीं।'
              : 'Grade A, Grade B, and the lowest price lock before inspection. No bargaining after the visit.'}
          </p>
        </div>

        {saved && (
          <div className="rounded-xl bg-[#EDF2EE] px-4 py-3 text-base text-[#143D2B]">
            {hi ? 'दाम लग गया। किसान अब इसे तुलना में देखेंगे।' : 'Price posted. Farmers can compare it now.'}
          </div>
        )}

        <div className="space-y-2">
          <span className="block text-base font-medium">{hi ? 'कौन सी फसल खरीदेंगे?' : 'Which crop are you buying?'}</span>
          <div className="grid grid-cols-3 gap-2">
            {CROPS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCrop(c)}
                className={`min-h-20 rounded-2xl border-2 flex flex-col items-center justify-center gap-1 cursor-pointer ${
                  crop === c ? 'border-[#143D2B] bg-[#EDF2EE]' : 'border-[#D9D3C7] bg-white'
                }`}
              >
                <span className="text-2xl">{CROP_ICONS[c]}</span>
                <span className="text-base font-semibold">{cropName(c)}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#F4F1EA] p-4 space-y-3">
          <p className="text-base font-semibold text-[#143D2B]">
            {hi ? 'प्रति क्विंटल दाम (₹)' : 'Price per quintal (₹)'}
          </p>
          <label className="block">
            <span className="block text-base mb-1">{hi ? 'ग्रेड A — बढ़िया अनाज' : 'Grade A — best grain'}</span>
            <input type="number" inputMode="numeric" value={priceA} onChange={(e) => setPriceA(Number(e.target.value))} className="field money text-xl font-semibold" />
          </label>
          <label className="block">
            <span className="block text-base mb-1">{hi ? 'ग्रेड B — साधारण अनाज' : 'Grade B — ordinary grain'}</span>
            <input type="number" inputMode="numeric" value={priceB} onChange={(e) => setPriceB(Number(e.target.value))} className="field money text-xl font-semibold" />
          </label>
          <label className="block">
            <span className="block text-base mb-1">{hi ? 'सबसे कम दाम — इससे नीचे नहीं खरीदेंगे' : 'Lowest price — you will not buy below this'}</span>
            <input type="number" inputMode="numeric" value={floorPrice} onChange={(e) => setFloorPrice(Number(e.target.value))} className="field money text-xl font-semibold text-[#8C2D19]" />
          </label>
          <label className="block">
            <span className="block text-base mb-1">{hi ? 'कब मना करेंगे?' : 'When will you refuse the lot?'}</span>
            <input type="text" value={floorRule} onChange={(e) => setFloorRule(e.target.value)} className="field" />
          </label>
          <WarningBanner warnings={warnings} />
        </div>

        <div className="space-y-2">
          <span className="block text-base font-medium">{hi ? 'पैसा कब देंगे?' : 'When will you pay?'}</span>
          <div className="grid grid-cols-1 gap-2">
            {payments.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setPaymentTerms(item.value)}
                className={`min-h-12 rounded-xl border-2 px-4 text-left text-base font-semibold cursor-pointer ${
                  paymentTerms === item.value
                    ? 'border-[#143D2B] bg-[#143D2B] text-white'
                    : 'border-[#D9D3C7] bg-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <label className="block">
          <span className="block text-base font-medium mb-1.5">{t.mandiFeePct}</span>
          <input
            type="number"
            inputMode="decimal"
            step="0.5"
            min={0}
            max={10}
            value={mandiFeePct}
            onChange={(e) => setMandiFeePct(Number(e.target.value))}
            className="field"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="block text-base font-medium mb-1.5">{t.district}</span>
            <select value={district} onChange={(e) => setDistrict(e.target.value)} className="field">
              {BIHAR_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="block text-base font-medium mb-1.5">
              {hi ? 'किसान से दूरी (किमी)' : 'Distance from the farmer (km)'}
            </span>
            <input type="number" inputMode="numeric" min={0} value={distanceKm} onChange={(e) => setDistanceKm(Number(e.target.value))} className="field" />
          </label>
          <label className="block">
            <span className="block text-base font-medium mb-1.5">{hi ? 'कम से कम क्विंटल' : 'Minimum quintals'}</span>
            <input type="number" inputMode="numeric" min={1} value={minQty} onChange={(e) => setMinQty(Number(e.target.value))} className="field" />
          </label>
          <label className="block">
            <span className="block text-base font-medium mb-1.5">{hi ? 'ज़्यादा से ज़्यादा क्विंटल' : 'Maximum quintals'}</span>
            <input type="number" inputMode="numeric" min={1} value={maxQty} onChange={(e) => setMaxQty(Number(e.target.value))} className="field" />
          </label>
        </div>

        <div className="space-y-2">
          <span className="block text-base font-medium">{hi ? 'आप कौन हैं?' : 'What kind of buyer are you?'}</span>
          <div className="grid grid-cols-1 gap-2">
            {buyerTypes.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setBuyerType(type)}
                className={`min-h-12 rounded-xl border-2 px-4 text-base font-semibold cursor-pointer ${
                  buyerType === type ? 'border-[#143D2B] bg-[#EDF2EE] text-[#143D2B]' : 'border-[#D9D3C7] bg-white'
                }`}
              >
                {buyerTypeLabel(type)}
              </button>
            ))}
          </div>
        </div>

        <label className="block">
          <span className="block text-base font-medium mb-1.5">{hi ? 'मिल या व्यापार का नाम' : 'Mill or business name'}</span>
          <input
            type="text"
            value={buyerName}
            onChange={(e) => setBuyerName(e.target.value)}
            placeholder={hi ? 'जैसे राजगीर एग्रो मिल' : 'e.g. Rajgir Agro Mill'}
            className="field"
          />
        </label>
        <label className="block">
          <span className="block text-base font-medium mb-1.5">{hi ? 'फ़ोन (सौदा मानने के बाद खुलेगा)' : 'Phone (opens after the deal is accepted)'}</span>
          <input type="tel" value={buyerPhone} onChange={(e) => setBuyerPhone(e.target.value)} className="field" />
        </label>

        <button type="submit" className="btn-primary">
          {hi ? 'दाम लॉक करें और लगाएँ' : 'Lock prices and publish'}
        </button>
      </form>

      <section className="lg:col-span-7 space-y-3">
        <h3 className="text-2xl font-semibold">{hi ? 'लगे हुए दाम' : 'Prices already posted'}</h3>
        <p className="text-base text-[#3E433C]">
          {hi
            ? 'किसान इन्हीं दामों की तुलना करते हैं। ग्रेड बदलने पर दाम अपने आप बदलता है।'
            : 'Farmers compare these prices. The grade chosen at inspection picks the price.'}
        </p>
        <div className="space-y-3">
          {requirements.map((req) => (
            <article key={req.id} className="rounded-2xl bg-white border border-[#D9D3C7] p-4 sm:p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="text-xl font-semibold">{req.buyerName}</h4>
                  <p className="text-base text-[#3E433C]">
                    {CROP_ICONS[req.crop]} {cropName(req.crop)} · {req.district} · {req.distanceKm} km
                  </p>
                  <p className="text-base text-[#3E433C]">
                    {req.minQuantityQuintals}–{req.maxQuantityQuintals} {hi ? 'क्विंटल' : 'quintals'} · {req.paymentTerms}
                  </p>
                </div>
                <span className="text-sm font-semibold text-[#8C6D46]">
                  {req.isSeeded ? t.seededBadge : t.userCreatedBadge}
                </span>
              </div>
              <GradeScheduleBar gradePrices={req.gradePrices} floorPrice={req.floorPrice} />
              <p className="text-base text-[#3E433C]">
                <span className="font-semibold text-[#1A1D1B]">{hi ? 'मना करेंगे जब:' : 'Will refuse if:'}</span> {req.floorRule}
              </p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
