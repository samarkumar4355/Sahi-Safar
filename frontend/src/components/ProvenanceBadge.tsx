import React from 'react';
import { CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';

interface ProvenanceBadgeProps {
  type?: string;
  note?: string;
  size?: 'sm' | 'md';
}

export const ProvenanceBadge: React.FC<ProvenanceBadgeProps> = ({
  type = 'Verified data',
  note,
  size = 'sm',
}) => {
  const isVerified = type.toLowerCase().includes('verified');
  const isEstimate = type.toLowerCase().includes('estimate');

  const baseClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs font-medium';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border ${baseClasses} ${
        isVerified
          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
          : isEstimate
          ? 'bg-amber-50 text-amber-800 border-amber-300'
          : 'bg-purple-50 text-purple-800 border-purple-300'
      }`}
      title={note || (isVerified ? 'Official GTFS & DMRC tariff' : 'Documented heuristic calculation')}
    >
      {isVerified && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
      {isEstimate && <AlertCircle className="w-3.5 h-3.5 text-amber-600" />}
      {!isVerified && !isEstimate && <Sparkles className="w-3.5 h-3.5 text-purple-600" />}
      <span>{isVerified ? 'Verified data' : isEstimate ? 'Estimate' : 'Demo data'}</span>
    </span>
  );
};
