import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  Phone,
  WifiOff,
} from 'lucide-react';
import { REFERENCE_PRICES } from '../data/seedData';
import {
  calculateNetPayout,
  computeContractHeadlinePrice,
  maskPhone,
} from '../services/matching';
import type { ContractStatus, DealContract, Grade } from '../types';

interface ContractsTabProps {
  t: Record<string, string>;
  contracts: DealContract[];
  onRecordInspection: (contractId: string, grade: Grade, notes: string) => void;
  onAcceptContract: (contractId: string) => void;
  onDisputeContract: (contractId: string, reason: string) => void;
}

const TRAIL_STEPS = ['Listed', 'Interested', 'Sample/Visit', 'Inspected', 'Offer', 'Deal'] as const;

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
  contracts,
  onRecordInspection,
  onAcceptContract,
  onDisputeContract,
}) => {
  const [gradeInputs, setGradeInputs] = useState<Record<string, Grade>>({});
  const [noteInputs, setNoteInputs] = useState<Record<string, string>>({});
  const [disputeInputs, setDisputeInputs] = useState<Record<string, string>>({});
  const [showDisputeBox, setShowDisputeBox] = useState<Record<string, boolean>>({});

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E2DDD2] pb-4">
        <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#1A1D1B]">
          {t.contractsTitle}
        </h2>
        <p className="text-sm text-[#5A5E59] mt-1">{t.contractsSubtitle}</p>
      </div>

      <div className="divide-y divide-[#E2DDD2] border border-[#E2DDD2] rounded-lg bg-white">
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

          return (
            <div key={c.id} className="p-6 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-editorial text-xl font-medium text-[#1A1D1B]">
                      {c.crop} · {c.quantityQuintals} Q
                    </h3>
                    {c.isSeeded && (
                      <span className="text-xs text-[#8C6D46]">({t.seededBadge})</span>
                    )}
                    {c.offlineQueued && (
                      <span className="inline-flex items-center gap-1 text-xs text-[#8C6D46]">
                        <WifiOff className="w-3.5 h-3.5" /> {t.queuedActions}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#5A5E59] mt-1">
                    {c.sellerName} → {c.buyerName} · {c.district} ({c.distanceKm} km)
                  </p>
                  {c.aiEstimate && (
                    <p className="text-xs text-[#8C6D46] mt-0.5">
                      AI estimate (confirm at inspection): <strong>{c.aiEstimate.gradeRange}</strong>
                      {c.aiEstimate.confidenceLabel ? ` (${c.aiEstimate.confidenceLabel})` : ''}
                      {c.inspectedGrade ? ` · Buyer Inspected: Grade ${c.inspectedGrade}` : ''}
                    </p>
                  )}
                </div>

                <span
                  className={`text-xs font-medium px-3 py-1 rounded ${
                    c.status === 'accepted'
                      ? 'bg-[#143D2B] text-white'
                      : c.status === 'disputed'
                        ? 'bg-[#8C2D19] text-white'
                        : 'bg-[#F2EFE7] text-[#1A1D1B] border border-[#E2DDD2]'
                  }`}
                >
                  {statusLabel}
                </span>
              </div>

              {/* Status Trail */}
              <div className="grid grid-cols-6 gap-1.5 text-center">
                {TRAIL_STEPS.map((step, idx) => {
                  const done = idx <= activeStepIdx;
                  const isDisputedFinal = idx === 5 && c.status === 'disputed';
                  return (
                    <div key={step} className="space-y-1">
                      <div
                        className={`h-1 rounded-full ${
                          isDisputedFinal
                            ? 'bg-[#8C2D19]'
                            : done
                              ? 'bg-[#143D2B]'
                              : 'bg-[#E2DDD2]'
                        }`}
                      />
                      <div
                        className={`text-[11px] ${
                          isDisputedFinal
                            ? 'text-[#8C2D19] font-medium'
                            : done
                              ? 'text-[#143D2B] font-medium'
                              : 'text-[#9A9E98]'
                        }`}
                      >
                        {isDisputedFinal ? 'Disputed' : step}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Locked Pre-Agreed Price Schedule */}
              <div className="rounded-md bg-[#FAF8F4] border border-[#E2DDD2] p-4 space-y-2">
                <div className="text-xs text-[#5A5E59] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#143D2B]" />
                  <span>
                    Locked Schedule · {c.paymentTerms} · Mandi Fee {c.mandiFeePct}%
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-4 text-sm pt-1">
                  <div>
                    <div className="text-xs text-[#5A5E59]">Grade A</div>
                    <div className="font-medium text-[#1A1D1B]">₹{c.lockedGradePrices.A}/Q</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#5A5E59]">Grade B</div>
                    <div className="font-medium text-[#1A1D1B]">₹{c.lockedGradePrices.B}/Q</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#5A5E59]">Floor</div>
                    <div className="font-medium text-[#8C2D19]">₹{c.lockedFloorPrice}/Q</div>
                  </div>
                </div>
                <p className="text-xs text-[#5A5E59]">
                  <strong className="text-[#1A1D1B] font-medium">Floor Rule:</strong>{' '}
                  {c.lockedFloorRule}
                </p>
              </div>

              {/* Phone Reveal Gate */}
              <div
                className={`rounded-md border px-4 py-2.5 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 ${
                  phonesRevealed
                    ? 'border-[#143D2B] bg-[#EDF2EE] text-[#143D2B]'
                    : 'border-[#E2DDD2] bg-[#FAF8F4] text-[#5A5E59]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" />
                  Seller: {maskPhone(c.sellerPhone, phonesRevealed)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" />
                  Buyer: {maskPhone(c.buyerPhone, phonesRevealed)}
                </span>
              </div>

              {/* Buyer Inspection Form */}
              {(c.status === 'sample_requested' || c.status === 'visit_scheduled') && (
                <div className="rounded-md border border-[#E2DDD2] bg-[#F2EFE7] p-4 space-y-3">
                  <div className="text-xs font-medium text-[#143D2B] flex items-center gap-1.5">
                    <ClipboardCheck className="w-4 h-4" />
                    {t.recordInspection}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#5A5E59] mb-1">
                        {t.inspectedGrade}
                      </label>
                      <select
                        value={selectedGrade}
                        onChange={(e) =>
                          setGradeInputs({ ...gradeInputs, [c.id]: e.target.value as Grade })
                        }
                        className="w-full rounded border border-[#E2DDD2] bg-white px-3 py-2 text-sm"
                      >
                        <option value="A">Grade A (₹{c.lockedGradePrices.A}/Q)</option>
                        <option value="B">Grade B (₹{c.lockedGradePrices.B}/Q)</option>
                        <option value="Below Floor">Below Floor (Rejected)</option>
                      </select>
                    </div>
                    <div className="rounded border border-[#E2DDD2] bg-white px-3 py-2 flex flex-col justify-center">
                      <div className="text-xs text-[#5A5E59]">{t.autoComputedPrice}</div>
                      <div className="text-sm font-semibold text-[#143D2B]">
                        {previewPayout
                          ? `₹${previewPayout.netPayoutPerQuintal}/Q Net`
                          : 'Below Floor'}
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#5A5E59] mb-1">
                      {t.inspectionNotes}
                    </label>
                    <input
                      type="text"
                      value={noteInputs[c.id] ?? ''}
                      onChange={(e) => setNoteInputs({ ...noteInputs, [c.id]: e.target.value })}
                      placeholder="e.g. Digital meter moisture 13.7%, clean sample"
                      className="w-full rounded border border-[#E2DDD2] bg-white px-3 py-2 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onRecordInspection(
                        c.id,
                        selectedGrade,
                        noteInputs[c.id] ?? 'Verified at physical inspection',
                      )
                    }
                    className="w-full rounded-md bg-[#143D2B] hover:bg-[#0E2C1F] text-white font-medium py-2.5 px-4 text-xs transition cursor-pointer"
                  >
                    {t.submitInspection}
                  </button>
                </div>
              )}

              {/* Saved Outcome Record */}
              {(c.status === 'inspected' || c.status === 'accepted' || c.status === 'disputed') && (
                <div className="rounded-md border border-[#E2DDD2] bg-[#FAF8F4] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="text-[#5A5E59]">
                      {t.inspectedGrade}:{' '}
                      <strong className="text-[#1A1D1B] font-medium">{c.inspectedGrade}</strong>
                    </span>
                    {c.computedNetPayoutPerQuintal ? (
                      <span className="font-semibold text-[#143D2B]">
                        Headline ₹{c.computedHeadlinePrice}/Q → Net ₹{c.computedNetPayoutPerQuintal}/Q
                        {' · '}Total ₹
                        {(c.computedNetPayoutPerQuintal * c.quantityQuintals).toLocaleString('en-IN')}
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-[#8C2D19]">
                        {t.belowFloorWarning}
                      </span>
                    )}
                  </div>
                  {c.inspectionNotes && (
                    <p className="text-xs text-[#5A5E59]">
                      <strong className="text-[#1A1D1B] font-medium">Inspection Record:</strong>{' '}
                      {c.inspectionNotes}
                    </p>
                  )}

                  {c.status === 'inspected' && (
                    <div className="pt-1 space-y-2.5">
                      <div className="flex flex-wrap gap-3">
                        {c.computedNetPayoutPerQuintal && (
                          <button
                            type="button"
                            onClick={() => onAcceptContract(c.id)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md bg-[#143D2B] hover:bg-[#0E2C1F] text-white font-medium py-2.5 px-4 text-xs transition cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            {t.acceptPrice}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setShowDisputeBox({ ...showDisputeBox, [c.id]: !showDisputeBox[c.id] })
                          }
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md border border-[#8C2D19] text-[#8C2D19] hover:bg-[#FDF6F5] font-medium py-2.5 px-4 text-xs transition cursor-pointer"
                        >
                          <AlertTriangle className="w-4 h-4" />
                          {t.disputePrice}
                        </button>
                      </div>

                      {showDisputeBox[c.id] && (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={disputeInputs[c.id] ?? ''}
                            onChange={(e) =>
                              setDisputeInputs({ ...disputeInputs, [c.id]: e.target.value })
                            }
                            placeholder={t.disputePlaceholder}
                            className="flex-1 rounded border border-[#C59B95] bg-white px-3 py-2 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              onDisputeContract(
                                c.id,
                                disputeInputs[c.id]?.trim() || 'Grade mismatch at inspection',
                              )
                            }
                            className="rounded bg-[#8C2D19] text-white font-medium px-4 py-2 text-xs cursor-pointer"
                          >
                            {t.submitDispute}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {c.status === 'disputed' && c.disputeReason && (
                    <div className="text-xs text-[#8C2D19] bg-[#FDF6F5] border border-[#C59B95] rounded p-2.5">
                      <strong>Saved Dispute Reason:</strong> {c.disputeReason}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
