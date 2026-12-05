import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface WarningBannerProps {
  warnings: string[];
}

export const WarningBanner: React.FC<WarningBannerProps> = ({ warnings }) => {
  if (warnings.length === 0) return null;
  return (
    <div className="rounded-md border border-[#C59B95] bg-[#FDF6F5] p-3 space-y-1">
      {warnings.map((w, idx) => (
        <div key={idx} className="flex items-start gap-2 text-xs text-[#6B2D26]">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{w}</span>
        </div>
      ))}
    </div>
  );
};
