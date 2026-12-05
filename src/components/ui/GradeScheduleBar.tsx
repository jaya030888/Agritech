import React from 'react';
import type { GradePriceSchedule } from '../../types';

interface GradeScheduleBarProps {
  gradePrices: GradePriceSchedule;
  floorPrice: number;
}

export const GradeScheduleBar: React.FC<GradeScheduleBarProps> = ({
  gradePrices,
  floorPrice,
}) => {
  return (
    <div className="grid grid-cols-3 gap-2">
      <div className="rounded-xl bg-[#EDF2EE] px-3 py-3">
        <div className="text-sm text-[#3E433C]">Grade A</div>
        <div className="money text-xl font-semibold text-[#143D2B]">₹{gradePrices.A}</div>
      </div>
      <div className="rounded-xl bg-[#F4F1EA] px-3 py-3">
        <div className="text-sm text-[#3E433C]">Grade B</div>
        <div className="money text-xl font-semibold text-[#1A1D1B]">₹{gradePrices.B}</div>
      </div>
      <div className="rounded-xl bg-[#FDF6F5] px-3 py-3">
        <div className="text-sm text-[#3E433C]">Floor</div>
        <div className="money text-xl font-semibold text-[#8C2D19]">₹{floorPrice}</div>
      </div>
    </div>
  );
};
