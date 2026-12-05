import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Phone, WifiOff } from 'lucide-react';
import { REFERENCE_PRICES } from '../data/seedData';
import {
  calculateNetPayout,
  computeContractHeadlinePrice,
  maskPhone,
} from '../services/matching';
import type { ContractStatus, DealContract, Grade, Language } from '../types';

interface ContractsTabProps {
  t: Record<string, string>;
  lang: Language;
  contracts: DealContract[];
  onRecordInspection: (contractId: string, grade: Grade, notes: string) => void;
  onAcceptContract: (contractId: string) => void;
  onDisputeContract: (contractId: string, reason: string) => void;
}

const TRAIL_STEPS = ['Listed', 'Interested', 'Visit', 'Checked', 'Offer', 'Deal'] as const;

function getCompletedStepIndex(status: ContractStatus): number {
  switch (status) {
    case 'sample_requested':
    case 'visit_scheduled':
      return 2;
    case 'inspected':
      return 4;
    case 'accepted':
    case 'disputed':
      return 5;
  }
}

export const ContractsTab: React.FC<ContractsTabProps> = ({
  t,
  lang,
  contracts,
  onRecordInspection,
  onAcceptContract,
  onDisputeContract,
}) => {
  const hi = lang === 'hi';
  const [gradeInputs, setGradeInputs] = useState<Record<string, Grade>>({});
  const [noteInputs, setNoteInputs] = useState<Record<string, string>>({});
  const [disputeInputs, setDisputeInputs] = useState<Record<string, string>>({});
  const [showDisputeBox, setShowDisputeBox] = useState<Record<string, boolean>>({});

  const trailLabel = (step: (typeof TRAIL_STEPS)[number], disputed: boolean) => {
    if (disputed && step === 'Deal') return hi ? 'विवाद' : 'Disputed';
    if (!hi) return step;
    const map: Record<(typeof TRAIL_STEPS)[number], string> = {
      Listed: 'सूची',
      Interested: 'रुचि',
      Visit: 'मुलाकात',
      Checked: 'जांच',
      Offer: 'दाम',
      Deal: 'सौदा',
    };
    return map[step];
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl sm:text-3xl font-semibold text-[#1A1D1B]">
          {hi ? 'सौदे और जांच' : 'Deals and inspection'}
        </h2>
        <p className="text-base text-[#3E433C] mt-1">
          {hi
            ? 'जांच का ग्रेड दाम खुद चुनता है। दोनों मानें तभी फ़ोन नंबर खुलता है।'
            : 'The inspected grade picks the price. Phone numbers open only when both sides agree.'}
        </p>
      </div>

      {contracts.length === 0 && (
        <p className="rounded-2xl bg-white border border-[#D9D3C7] p-5 text-base">
          {hi ? 'अभी कोई सौदा नहीं है। फसल बेचें और खरीदार को बुलाएँ।' : 'No deals yet. Sell a crop and ask a buyer to visit.'}
        </p>
      )}

      <div className="space-y-4">
        {contracts.map((c) => {
          const selectedGrade = gradeInputs[c.id] ?? c.inspectedGrade ?? 'A';
          const previewHeadline = computeContractHeadlinePrice(selectedGrade, c.lockedGradePrices);
          const ref = REFERENCE_PRICES[c.crop];
          const previewPayout = previewHeadline
            ? calculateNetPayout({
                headlinePrice: previewHeadline,
                distanceKm: c.distanceKm,
                transportRatePerKmPerQuintal: c.transportRatePerKmPerQuintal,
                mandiFeePct: c.mandiFeePct,
                creditCostPct: c.creditCostPct,
                quantityQuintals: c.quantityQuintals,
                mspPerQuintal: ref.mspPerQuintal,
              })
            : undefined;

          const statusLabel = t[`status_${c.status}`] ?? c.status;
          const activeStepIdx = getCompletedStepIndex(c.status);
          const phonesRevealed = c.status === 'accepted';
          const cropLabel = hi ? (c.crop === 'Paddy' ? 'धान' : c.crop === 'Wheat' ? 'गेहूँ' : 'मक्का') : c.crop;

          return (
            <article key={c.id} className="rounded-2xl bg-white border border-[#D9D3C7] p-4 sm:p-6 space-y-4">
              <div className="space-y-2">
                <span
                  className={`inline-flex text-sm font-semibold px-3 py-2 rounded-full ${
                    c.status === 'accepted'
                      ? 'bg-[#143D2B] text-white'
                      : c.status === 'disputed'
                        ? 'bg-[#8C2D19] text-white'
                        : 'bg-[#F4F1EA] text-[#1A1D1B]'
                  }`}
                >
                  {statusLabel}
                </span>
                <h3 className="text-2xl font-semibold leading-tight">
                  {cropLabel} · {c.quantityQuintals} {hi ? 'क्विंटल' : 'quintals'}
                </h3>
                  <p className="text-base text-[#3E433C] mt-1">
                    {c.sellerName} → {c.buyerName}
                  </p>
                  <p className="text-base text-[#3E433C]">
                    {c.district} · {c.distanceKm} km
                    {c.isSeeded ? ` · ${t.seededBadge}` : ''}
                  </p>
                  {c.offlineQueued && (
                    <p className="mt-1 inline-flex items-center gap-1 text-base text-[#8C6D46]">
                      <WifiOff className="w-4 h-4" /> {t.queuedActions}
                    </p>
                  )}
              </div>

              <div className="flex flex-wrap gap-2">
                {TRAIL_STEPS.map((step, idx) => {
                  const done = idx <= activeStepIdx;
                  const isDisputedFinal = idx === 5 && c.status === 'disputed';
                  return (
                    <span
                      key={step}
                      className={`rounded-full px-3 py-2 text-sm font-semibold ${
                        isDisputedFinal
                          ? 'bg-[#FDF6F5] text-[#8C2D19]'
                          : done
                            ? 'bg-[#143D2B] text-white'
                            : 'bg-[#F4F1EA] text-[#5C624F]'
                      }`}
                    >
                      {idx + 1}. {trailLabel(step, isDisputedFinal)}
                    </span>
                  );
                })}
              </div>

              <div className="rounded-2xl bg-[#F4F1EA] p-4 space-y-3">
                <p className="text-base text-[#3E433C]">
                  {hi ? 'लॉक दाम' : 'Locked prices'} · {c.paymentTerms} · {hi ? 'शुल्क' : 'Fee'} {c.mandiFeePct}%
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl bg-white p-3">
                    <div className="text-sm text-[#3E433C]">A</div>
                    <div className="money text-xl font-semibold">₹{c.lockedGradePrices.A}</div>
                  </div>
                  <div className="rounded-xl bg-white p-3">
                    <div className="text-sm text-[#3E433C]">B</div>
                    <div className="money text-xl font-semibold">₹{c.lockedGradePrices.B}</div>
                  </div>
                  <div className="rounded-xl bg-white p-3">
                    <div className="text-sm text-[#3E433C]">{hi ? 'न्यूनतम' : 'Floor'}</div>
                    <div className="money text-xl font-semibold text-[#8C2D19]">₹{c.lockedFloorPrice}</div>
                  </div>
                </div>
                <p className="text-base">
                  <span className="font-semibold">{hi ? 'मना करेंगे जब:' : 'Will refuse if:'}</span> {c.lockedFloorRule}
                </p>
              </div>

              <div className={`rounded-2xl border p-4 space-y-2 text-base ${phonesRevealed ? 'border-[#143D2B] bg-[#EDF2EE]' : 'border-[#D9D3C7] bg-[#F4F1EA] text-[#3E433C]'}`}>
                <p className="inline-flex items-center gap-2">
                  <Phone className="w-5 h-5" />
                  {hi ? 'किसान' : 'Farmer'}:{' '}
                  {phonesRevealed ? (
                    <a className="font-semibold underline" href={`tel:${c.sellerPhone.replace(/\s/g, '')}`}>
                      {c.sellerPhone}
                    </a>
                  ) : (
                    maskPhone(c.sellerPhone, false)
                  )}
                </p>
                <p className="inline-flex items-center gap-2">
                  <Phone className="w-5 h-5" />
                  {hi ? 'खरीदार' : 'Buyer'}:{' '}
                  {phonesRevealed ? (
                    <a className="font-semibold underline" href={`tel:${c.buyerPhone.replace(/\s/g, '')}`}>
                      {c.buyerPhone}
                    </a>
                  ) : (
                    maskPhone(c.buyerPhone, false)
                  )}
                </p>
                {!phonesRevealed && (
                  <p className="text-sm">{hi ? 'नंबर सौदा मानने के बाद खुलेगा।' : 'Numbers open after the deal is accepted.'}</p>
                )}
              </div>

              {(c.status === 'sample_requested' || c.status === 'visit_scheduled') && (
                <div className="rounded-2xl bg-[#EFEADF] p-4 space-y-3">
                  <h4 className="text-lg font-semibold">{hi ? 'जांच का ग्रेड लिखें (खरीदार)' : 'Record the inspected grade (buyer)'}</h4>
                  <div className="grid grid-cols-1 gap-2">
                    {(
                      [
                        ['A', `Grade A · ₹${c.lockedGradePrices.A}`],
                        ['B', `Grade B · ₹${c.lockedGradePrices.B}`],
                        ['Below Floor', hi ? 'न्यूनतम से नीचे — खरीद नहीं' : 'Below floor — no purchase'],
                      ] as const
                    ).map(([grade, label]) => (
                      <button
                        key={grade}
                        type="button"
                        onClick={() => setGradeInputs({ ...gradeInputs, [c.id]: grade })}
                        className={`min-h-12 rounded-xl border-2 px-4 text-left text-base font-semibold cursor-pointer ${
                          selectedGrade === grade
                            ? grade === 'Below Floor'
                              ? 'border-[#8C2D19] bg-[#8C2D19] text-white'
                              : 'border-[#143D2B] bg-[#143D2B] text-white'
                            : 'border-[#D9D3C7] bg-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  {previewPayout ? (
                    <div className="rounded-xl bg-[#143D2B] text-white p-4">
                      <div className="text-sm text-[#D7E6DC]">{hi ? 'हाथ में / क्विंटल' : 'In hand / quintal'}</div>
                      <div className="money text-4xl font-semibold">₹{previewPayout.netPayoutPerQuintal}</div>
                      <div className="text-base mt-1">
                        {hi ? 'पूरे लॉट पर' : 'Full lot'} ₹
                        {previewPayout.totalNetPayout.toLocaleString('en-IN')}
                      </div>
                    </div>
                  ) : (
                    <p className="text-base font-semibold text-[#8C2D19]">{t.belowFloorWarning}</p>
                  )}
                  <label className="block">
                    <span className="block text-base font-medium mb-1.5">{hi ? 'जांच नोट' : 'Inspection note'}</span>
                    <input
                      type="text"
                      value={noteInputs[c.id] ?? ''}
                      onChange={(e) => setNoteInputs({ ...noteInputs, [c.id]: e.target.value })}
                      placeholder={hi ? 'जैसे नमी 13.7%, साफ नमूना' : 'e.g. moisture 13.7%, clean sample'}
                      className="field"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      onRecordInspection(c.id, selectedGrade, noteInputs[c.id] ?? 'Verified at physical inspection')
                    }
                    className="btn-primary"
                  >
                    {hi ? 'ग्रेड लॉक करें और दाम निकालें' : 'Lock grade and calculate price'}
                  </button>
                </div>
              )}

              {(c.status === 'inspected' || c.status === 'accepted' || c.status === 'disputed') && (
                <div className="rounded-2xl border border-[#D9D3C7] p-4 space-y-3">
                  <p className="text-base">
                    {hi ? 'जाँचा गया ग्रेड' : 'Inspected grade'}:{' '}
                    <strong>{c.inspectedGrade}</strong>
                  </p>
                  {c.computedNetPayoutPerQuintal ? (
                    <div>
                      <p className="text-sm text-[#3E433C]">{hi ? 'हाथ में / क्विंटल' : 'In hand / quintal'}</p>
                      <p className="money text-4xl font-semibold text-[#143D2B]">₹{c.computedNetPayoutPerQuintal}</p>
                      <p className="text-base text-[#3E433C]">
                        {hi ? 'लिखा दाम' : 'Written'} ₹{c.computedHeadlinePrice} · {hi ? 'कुल' : 'Total'} ₹
                        {(c.computedNetPayoutPerQuintal * c.quantityQuintals).toLocaleString('en-IN')}
                      </p>
                    </div>
                  ) : (
                    <p className="text-base font-semibold text-[#8C2D19]">{t.belowFloorWarning}</p>
                  )}
                  {c.inspectionNotes && (
                    <p className="text-base text-[#3E433C]">
                      <span className="font-semibold text-[#1A1D1B]">{hi ? 'नोट:' : 'Note:'}</span> {c.inspectionNotes}
                    </p>
                  )}
                  {c.aiEstimate && (
                    <p className="text-sm text-[#8C6D46]">
                      {t.aiEstimateBadge}: {c.aiEstimate.gradeRange}
                    </p>
                  )}

                  {c.status === 'inspected' && (
                    <div className="space-y-2">
                      {c.computedNetPayoutPerQuintal && (
                        <button type="button" onClick={() => onAcceptContract(c.id)} className="btn-primary">
                          <CheckCircle2 className="w-5 h-5" />
                          {hi ? 'सौदा मानें और फ़ोन खोलें' : 'Accept and show phone numbers'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowDisputeBox({ ...showDisputeBox, [c.id]: !showDisputeBox[c.id] })}
                        className="w-full min-h-12 rounded-xl border-2 border-[#8C2D19] text-[#8C2D19] text-base font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <AlertTriangle className="w-5 h-5" />
                        {hi ? 'ग्रेड पर एतराज है' : 'I dispute this grade'}
                      </button>
                      {showDisputeBox[c.id] && (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={disputeInputs[c.id] ?? ''}
                            onChange={(e) => setDisputeInputs({ ...disputeInputs, [c.id]: e.target.value })}
                            placeholder={hi ? 'कारण लिखें, जैसे नमी मीटर अलग है' : t.disputePlaceholder}
                            className="field"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onDisputeContract(c.id, disputeInputs[c.id]?.trim() || 'Grade mismatch at inspection')
                            }
                            className="w-full min-h-12 rounded-xl bg-[#8C2D19] text-white text-base font-semibold cursor-pointer"
                          >
                            {hi ? 'एतराज सहेजें' : 'Save the dispute'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {c.status === 'disputed' && c.disputeReason && (
                    <div className="text-base text-[#8C2D19] bg-[#FDF6F5] border border-[#C59B95] rounded-xl p-3">
                      <strong>{hi ? 'सहेजा गया कारण:' : 'Saved reason:'}</strong> {c.disputeReason}
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
