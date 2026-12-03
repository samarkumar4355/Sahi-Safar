import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Train,
  Bus,
  Footprints,
  Clock,
  IndianRupee,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Sparkles,
  Zap,
  Navigation,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { JourneyOption, JourneyLeg } from '../types';
import { ProvenanceBadge } from './ProvenanceBadge';

interface JourneyCardProps {
  option: JourneyOption;
  isSelected: boolean;
  onSelect: (option: JourneyOption) => void;
  onStartNavigation: (option: JourneyOption) => void;
}

export const JourneyCard: React.FC<JourneyCardProps> = ({
  option,
  isSelected,
  onSelect,
  onStartNavigation,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const handleCardClick = () => {
    onSelect(option);
    // Fire celebratory confetti burst on journey selection!
    try {
      confetti({
        particleCount: 45,
        spread: 60,
        origin: { y: 0.8 },
        colors: ['#FFC93C', '#2EC4B6', '#FF6B6B', '#4CC9F0', '#B388FF'],
      });
    } catch (e) {
      // ignore
    }
  };

  const getModeIcon = (mode: string, leg?: JourneyLeg) => {
    switch (mode) {
      case 'metro':
        return (
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold text-white shadow-2xs"
            style={{ backgroundColor: leg?.line_color || '#1E88E5' }}
          >
            <Train className="w-3.5 h-3.5" />
            <span>{leg?.line_name || 'Metro'}</span>
          </span>
        );
      case 'bus':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-coral text-white shadow-2xs">
            <Bus className="w-3.5 h-3.5" />
            <span>{leg?.route_number ? `Bus ${leg.route_number}` : 'DTC Bus'}</span>
          </span>
        );
      case 'erickshaw':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-mint text-white shadow-2xs">
            <Zap className="w-3.5 h-3.5" />
            <span>E-Rickshaw</span>
          </span>
        );
      case 'auto':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-amber-500 text-white shadow-2xs">
            <span>Auto</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-navy">
            <Footprints className="w-3 h-3 text-navy/60" />
            <span>Walk</span>
          </span>
        );
    }
  };

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      onClick={handleCardClick}
      className={`relative bg-white rounded-3xl p-5 mb-4 border-2 transition-all cursor-pointer ${
        isSelected
          ? 'border-sunshine shadow-joyful ring-4 ring-sunshine/20'
          : 'border-sunshine/30 hover:border-sunshine/60 shadow-sm'
      }`}
    >
      {/* Top Header: Badge, Title & Provenance */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span
            className={`text-xs font-extrabold px-3 py-1 rounded-full uppercase tracking-wider ${
              option.badge === 'Cheapest'
                ? 'bg-mint text-white shadow-2xs'
                : option.badge === 'Fastest'
                ? 'bg-coral text-white shadow-2xs'
                : 'bg-skyblue text-white shadow-2xs'
            }`}
          >
            {option.badge}
          </span>
          <h4 className="font-display font-bold text-base md:text-lg text-navy">{option.title}</h4>
        </div>
        <ProvenanceBadge type={option.provenance} note={option.provenance_note} />
      </div>

      {/* Metrics Row: Fare, Duration, Walk, Carbon */}
      <div className="grid grid-cols-3 gap-2 bg-cream/50 rounded-2xl p-3 mb-4 border border-sunshine/20 text-center">
        <div>
          <span className="text-[11px] text-navy/60 font-medium block">Total Fare</span>
          <span className="font-display font-extrabold text-xl text-navy flex items-center justify-center">
            ₹{option.total_fare}
          </span>
          {option.women_fare === 0 && (
            <span className="text-[10px] font-bold text-coral block">Pink Pass: Free</span>
          )}
        </div>
        <div>
          <span className="text-[11px] text-navy/60 font-medium block">Time</span>
          <span className="font-display font-extrabold text-xl text-navy">
            {option.total_duration_mins} <span className="text-xs font-normal text-navy/70">mins</span>
          </span>
        </div>
        <div>
          <span className="text-[11px] text-navy/60 font-medium block">Walking</span>
          <span className="font-display font-extrabold text-xl text-navy">
            {option.total_walking_m} <span className="text-xs font-normal text-navy/70">m</span>
          </span>
        </div>
      </div>

      {/* Visual Multi-Segment Timeline */}
      <div className="mb-4">
        <span className="text-[11px] font-semibold text-navy/60 block mb-1.5">Route Timeline:</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {option.legs.map((leg, idx) => (
            <React.Fragment key={idx}>
              {getModeIcon(leg.mode, leg)}
              {idx < option.legs.length - 1 && <span className="text-xs text-navy/40 font-bold">→</span>}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Gemma Verdict & Explanation */}
      <div className="bg-lilac/10 border border-lilac/30 rounded-2xl p-3 mb-3 flex items-start gap-2.5">
        <Sparkles className="w-4 h-4 text-lilac shrink-0 mt-0.5" />
        <p className="text-xs text-navy font-medium leading-relaxed">
          <strong className="text-navy">Saathi's Note:</strong> {option.saathi_verdict}
        </p>
      </div>

      {/* Card Actions: Start Navigation & Expand Details */}
      <div className="flex items-center justify-between pt-2 border-t border-gray-100">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onStartNavigation(option);
          }}
          className="flex items-center gap-1.5 bg-sunshine hover:bg-sunshine/80 text-navy font-bold px-4 py-2 rounded-full text-xs shadow-sm transition-all active:scale-95"
        >
          <Navigation className="w-3.5 h-3.5" />
          <span>Start Navigation</span>
        </button>

        <button
          onClick={(e) => {
            e.stopPropagation();
            setIsExpanded(!isExpanded);
          }}
          className="flex items-center gap-1 text-xs font-semibold text-navy/75 hover:text-navy px-3 py-1.5 rounded-full hover:bg-cream transition-all"
        >
          <span>{isExpanded ? 'Hide Steps' : 'View Steps'}</span>
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {/* Detailed Step-by-Step Leg Expansion */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 pt-3 border-t border-sunshine/20 space-y-3"
          >
            {option.legs.map((leg, lIdx) => (
              <div key={lIdx} className="flex items-start gap-3 text-xs bg-cream/40 p-3 rounded-2xl">
                <div className="mt-0.5">{getModeIcon(leg.mode, leg)}</div>
                <div className="flex-1">
                  <div className="flex items-center justify-between font-bold text-navy mb-0.5">
                    <span>{leg.from_name} → {leg.to_name}</span>
                    <span>{leg.duration_mins} mins</span>
                  </div>
                  <p className="text-navy/80">{leg.instructions}</p>
                  <div className="flex items-center gap-2 mt-1 text-[11px] text-navy/60">
                    <span>{leg.distance_km} km</span>
                    {leg.fare > 0 && <span>• ₹{leg.fare}</span>}
                    <ProvenanceBadge type={leg.provenance} size="sm" />
                  </div>
                </div>
              </div>
            ))}

            {/* Ride App Deep Links */}
            {option.deeplinks && (
              <div className="pt-2">
                <span className="text-[11px] font-bold text-navy/60 block mb-1.5">
                  Book direct ride (official deep links):
                </span>
                <div className="flex items-center gap-2">
                  <a
                    href={option.deeplinks.uber}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="flex-1 text-center py-2 px-3 rounded-xl bg-black text-white text-xs font-bold hover:opacity-90 transition-all flex items-center justify-center gap-1"
                  >
                    <span>Uber</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href={option.deeplinks.ola}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="flex-1 text-center py-2 px-3 rounded-xl bg-lime-500 text-navy text-xs font-bold hover:opacity-90 transition-all flex items-center justify-center gap-1"
                  >
                    <span>Ola</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href={option.deeplinks.rapido}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="flex-1 text-center py-2 px-3 rounded-xl bg-yellow-400 text-navy text-xs font-bold hover:opacity-90 transition-all flex items-center justify-center gap-1"
                  >
                    <span>Rapido</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
