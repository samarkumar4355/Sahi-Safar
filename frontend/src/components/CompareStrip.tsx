import React from 'react';
import { motion } from 'framer-motion';
import { IndianRupee, Clock, Footprints } from 'lucide-react';
import { JourneyOption } from '../types';

interface CompareStripProps {
  options: JourneyOption[];
  selectedOptionId: string;
  onSelectOption: (id: string) => void;
}

export const CompareStrip: React.FC<CompareStripProps> = ({
  options,
  selectedOptionId,
  onSelectOption,
}) => {
  if (options.length < 2) return null;

  const minFare = Math.min(...options.map((o) => o.total_fare));
  const maxFare = Math.max(...options.map((o) => o.total_fare), 1);
  const minTime = Math.min(...options.map((o) => o.total_duration_mins));
  const maxTime = Math.max(...options.map((o) => o.total_duration_mins), 1);
  const minWalk = Math.min(...options.map((o) => o.total_walking_m));
  const maxWalk = Math.max(...options.map((o) => o.total_walking_m), 1);

  return (
    <div className="bg-white rounded-3xl p-4 my-4 shadow-sm border border-sunshine/40">
      <h3 className="font-display font-bold text-sm text-navy mb-3 flex items-center justify-between">
        <span>Quick Route Comparison</span>
        <span className="text-xs text-navy/60 font-sans font-normal">Tap to view on map</span>
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {options.map((opt) => {
          const isSelected = opt.id === selectedOptionId;
          const farePct = Math.round((opt.total_fare / maxFare) * 100);
          const timePct = Math.round((opt.total_duration_mins / maxTime) * 100);
          const walkPct = Math.round((opt.total_walking_m / maxWalk) * 100);

          return (
            <motion.div
              key={opt.id}
              whileTap={{ scale: 0.98 }}
              onClick={() => onSelectOption(opt.id)}
              className={`p-3 rounded-2xl border-2 transition-all cursor-pointer ${
                isSelected
                  ? 'border-sunshine bg-sunshine/10 shadow-sm'
                  : 'border-sunshine/20 hover:border-sunshine/50 bg-cream/30'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-xs text-navy truncate">{opt.title}</span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    opt.badge === 'Cheapest'
                      ? 'bg-mint/20 text-mint'
                      : opt.badge === 'Fastest'
                      ? 'bg-coral/20 text-coral'
                      : 'bg-skyblue/20 text-skyblue'
                  }`}
                >
                  {opt.badge}
                </span>
              </div>

              {/* Fare metric */}
              <div className="space-y-1 text-xs">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-navy/70 flex items-center gap-1">
                    <IndianRupee className="w-3 h-3 text-mint" /> Fare
                  </span>
                  <span className="font-bold text-navy">₹{opt.total_fare}</span>
                </div>
                <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${farePct}%` }}
                    transition={{ duration: 0.6 }}
                    className="h-full bg-mint rounded-full"
                  />
                </div>

                {/* Duration metric */}
                <div className="flex items-center justify-between text-[11px] pt-1">
                  <span className="text-navy/70 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-coral" /> Time
                  </span>
                  <span className="font-bold text-navy">{opt.total_duration_mins} mins</span>
                </div>
                <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${timePct}%` }}
                    transition={{ duration: 0.6, delay: 0.1 }}
                    className="h-full bg-coral rounded-full"
                  />
                </div>

                {/* Walk metric */}
                <div className="flex items-center justify-between text-[11px] pt-1">
                  <span className="text-navy/70 flex items-center gap-1">
                    <Footprints className="w-3 h-3 text-skyblue" /> Walk
                  </span>
                  <span className="font-bold text-navy">{opt.total_walking_m}m</span>
                </div>
                <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${walkPct}%` }}
                    transition={{ duration: 0.6, delay: 0.2 }}
                    className="h-full bg-skyblue rounded-full"
                  />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
