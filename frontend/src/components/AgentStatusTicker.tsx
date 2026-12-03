import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Compass, GitMerge, IndianRupee, MapPin, Sparkles, Footprints } from 'lucide-react';
import { AgentStatusStep } from '../types';

interface AgentStatusTickerProps {
  steps: AgentStatusStep[];
}

export const AgentStatusTicker: React.FC<AgentStatusTickerProps> = ({ steps }) => {
  if (steps.length === 0) return null;

  const getToolIcon = (tool?: string) => {
    switch (tool) {
      case 'geocode_place':
        return <MapPin className="w-4 h-4 text-coral" />;
      case 'plan_journey':
        return <Compass className="w-4 h-4 text-sunshine" />;
      case 'get_metro_fare':
        return <IndianRupee className="w-4 h-4 text-mint" />;
      case 'walking_route':
        return <Footprints className="w-4 h-4 text-skyblue" />;
      default:
        return <Sparkles className="w-4 h-4 text-lilac" />;
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto my-4 px-4">
      <div className="bg-white/95 rounded-2xl p-4 shadow-joyful border-2 border-sunshine/40">
        <div className="flex items-center gap-2 mb-3">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
            className="w-4 h-4 rounded-full border-2 border-sunshine border-t-navy"
          />
          <span className="font-display font-bold text-sm text-navy">Saathi is working with Gemma 4:</span>
        </div>

        <div className="space-y-2">
          <AnimatePresence>
            {steps.map((s, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: -10, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="flex items-center gap-2.5 text-xs text-navy bg-cream/70 rounded-xl px-3 py-2 border border-sunshine/30"
              >
                <div className="p-1 rounded-full bg-white shadow-2xs">
                  {getToolIcon(s.tool)}
                </div>
                <div className="flex-1">
                  <span className="font-semibold text-navy">{s.message || s.status}</span>
                  {s.tool && (
                    <span className="ml-2 text-[10px] text-navy/50 font-mono bg-white px-1.5 py-0.5 rounded-sm">
                      {s.tool}()
                    </span>
                  )}
                </div>
                <span className="w-2 h-2 rounded-full bg-mint animate-pulse" />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
