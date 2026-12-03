import React from 'react';
import { motion } from 'framer-motion';
import { Shield, Sparkles, CheckCircle, Navigation, Train, ArrowRight } from 'lucide-react';
import { JourneyOption } from '../types';
import { ProvenanceBadge } from './ProvenanceBadge';

interface WomenSafetyBannerProps {
  safeOption: JourneyOption;
  onSelect: (option: JourneyOption) => void;
  onStartNavigation: (option: JourneyOption) => void;
}

export const WomenSafetyBanner: React.FC<WomenSafetyBannerProps> = ({
  safeOption,
  onSelect,
  onStartNavigation,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-r from-purple-50 via-white to-pink-50 rounded-3xl p-5 mb-5 border-2 border-purple-300 shadow-joyful"
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <span className="p-2 rounded-full bg-purple-600 text-white shadow-xs">
            <Shield className="w-4 h-4 fill-white" />
          </span>
          <div>
            <span className="font-display font-extrabold text-sm md:text-base text-purple-950 flex items-center gap-1.5">
              <span>Saathi's Safety Recommendation for Women</span>
              <Sparkles className="w-3.5 h-3.5 text-sunshine fill-sunshine" />
            </span>
            <p className="text-[11px] text-purple-800 font-medium">
              Verified well-lit transit • DMRC Reserved Women's Coach • Monitored Concourse
            </p>
          </div>
        </div>
        <ProvenanceBadge type="Verified data" size="sm" />
      </div>

      <div className="bg-white/80 rounded-2xl p-3.5 my-2 border border-purple-200">
        <div className="flex items-center justify-between mb-1.5">
          <span className="font-bold text-xs text-navy flex items-center gap-1.5">
            <Train className="w-3.5 h-3.5 text-purple-600" />
            {safeOption.title}
          </span>
          <div className="flex items-center gap-2 text-xs font-bold">
            <span className="text-mint">₹{safeOption.total_fare}</span>
            <span>•</span>
            <span className="text-navy">{safeOption.total_duration_mins} mins</span>
          </div>
        </div>

        <p className="text-xs text-navy/80 leading-relaxed mb-2 font-medium">
          {safeOption.women_safety_note ||
            "DMRC reserves the very first coach of every train exclusively for women passengers, monitored with continuous CCTV cameras, platform guards, and well-lit underground pedestrian subways."}
        </p>

        {/* Safety Badges */}
        <div className="flex flex-wrap gap-1.5 text-[11px]">
          <span className="bg-purple-100 text-purple-800 font-bold px-2.5 py-0.5 rounded-full border border-purple-200">
            ✓ Reserved Women's Coach (Coach 1)
          </span>
          <span className="bg-emerald-100 text-emerald-800 font-bold px-2.5 py-0.5 rounded-full border border-emerald-200">
            ✓ 24/7 CCTV & Security Marshals
          </span>
          <span className="bg-blue-100 text-blue-800 font-bold px-2.5 py-0.5 rounded-full border border-blue-200">
            ✓ Well-Lit Station Gates
          </span>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          onClick={() => onSelect(safeOption)}
          className="text-xs font-bold text-purple-900 hover:text-purple-700 px-3 py-1.5 rounded-full hover:bg-purple-100/50 transition-all"
        >
          View Route Details
        </button>
        <button
          onClick={() => onStartNavigation(safeOption)}
          className="flex items-center gap-1 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs px-4 py-2 rounded-full shadow-xs active:scale-95 transition-all"
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>Follow This Safe Route</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </motion.div>
  );
};
