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
    <div className="grid grid-cols-3 gap-4 py-2.5 border-y border-[#E2DDD2] text-sm">
      <div>
        <div className="text-xs text-[#5A5E59]">Grade A</div>
        <div className="font-semibold text-[#143D2B]">₹{gradePrices.A}/Q</div>
      </div>
      <div>
        <div className="text-xs text-[#5A5E59]">Grade B</div>
        <div className="font-medium text-[#1A1D1B]">₹{gradePrices.B}/Q</div>
      </div>
      <div>
        <div className="text-xs text-[#5A5E59]">Floor</div>
        <div className="font-medium text-[#8C2D19]">₹{floorPrice}/Q</div>
      </div>
    </div>
  );
};
