import React from 'react';
import { RoadmapStep, NearestMetroInfo } from '../types';

interface VisualRoadmapProps {
  steps?: RoadmapStep[];
  nearestMetro?: NearestMetroInfo | null;
  googleMapsUrl?: string;
  activeStepNumber?: number;
  onSelectStep?: (step: RoadmapStep) => void;
  optionTitle?: string;
}

export const VisualRoadmap: React.FC<VisualRoadmapProps> = ({
  steps,
  nearestMetro,
  googleMapsUrl,
  activeStepNumber,
  onSelectStep,
  optionTitle,
}) => {
  if (!steps || steps.length === 0) return null;

  return (
    <div className="bg-white rounded-3xl p-5 md:p-6 border-2 border-sunshine/50 shadow-sm my-6 transition-all animate-fadeIn">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-sunshine/30">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xl">🗺️</span>
            <h3 className="font-extrabold text-navy text-lg md:text-xl tracking-tight">
              Step-by-Step Road Map Journey Guide
            </h3>
          </div>
          <p className="text-xs md:text-sm text-navy/70 mt-0.5">
            Turn-by-turn transit guide: nearest metro, line direction, exit gates & auto-rickshaw fares
          </p>
        </div>

        {googleMapsUrl && (
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-[#4285F4] to-[#34A853] text-white font-bold text-xs rounded-full shadow-sm hover:opacity-95 transition-all transform hover:-translate-y-0.5 self-start sm:self-auto"
            title="Open turn-by-turn road navigation in Google Maps app or browser"
          >
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
            </svg>
            <span>Open in Google Maps</span>
            <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded-full uppercase tracking-wider font-extrabold">GPS</span>
          </a>
        )}
      </div>

      {/* Detected Nearest Metro Banner */}
      {nearestMetro && (
        <div className="mt-4 p-3.5 bg-mint/10 border border-mint/40 rounded-2xl flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-3 w-3 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-mint opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-mint"></span>
            </span>
            <div className="text-xs md:text-sm text-navy">
              <span className="font-bold text-navy">Auto-Detected Nearest Metro: </span>
              <span className="font-extrabold text-navy underline decoration-mint decoration-2">
                {nearestMetro.name}
              </span>{' '}
              <span className="text-navy/70">
                ({nearestMetro.line_name} &bull; {Math.round(nearestMetro.distance_km * 1000)}m away)
              </span>
            </div>
          </div>
          <span className="text-[11px] font-bold bg-white text-navy px-2.5 py-1 rounded-full border border-mint/40 shadow-2xs">
            Direct First-Mile Connection
          </span>
        </div>
      )}

      {/* Stepper Timeline List */}
      <div className="relative mt-6 pl-4 md:pl-6 space-y-6 before:absolute before:top-3 before:bottom-3 before:left-7 md:before:left-9 before:w-1 before:bg-gradient-to-b before:from-sunshine before:via-mint before:to-coral">
        {steps.map((step) => {
          const isOrigin = step.type === 'origin';
          const isDest = step.type === 'destination';
          const isMetro = step.type === 'board_metro';
          const isAuto = step.type === 'auto_last_mile';
          const isDeboard = step.type === 'deboard_metro';
          const isActive = activeStepNumber === step.step_number;

          const badgeBg = isOrigin
            ? 'bg-sunshine/30 text-navy border-sunshine'
            : isDest
            ? 'bg-coral/20 text-coral border-coral/40'
            : isMetro
            ? 'bg-blue-100 text-blue-900 border-blue-300'
            : isAuto
            ? 'bg-amber-100 text-amber-900 border-amber-300'
            : 'bg-mint/20 text-navy border-mint/40';

          const markerColor = isOrigin
            ? 'bg-sunshine text-navy'
            : isDest
            ? 'bg-coral text-white'
            : isMetro
            ? 'bg-[#1E88E5] text-white'
            : isAuto
            ? 'bg-[#FF9800] text-navy'
            : 'bg-mint text-navy';

          return (
            <div
              key={step.step_number}
              onClick={() => onSelectStep && onSelectStep(step)}
              className={`relative flex items-start gap-3 md:gap-4 p-3.5 md:p-4 rounded-2xl transition-all cursor-pointer border ${
                isActive
                  ? 'bg-cream/90 border-navy shadow-sm ring-2 ring-sunshine'
                  : 'bg-cream/40 border-sunshine/30 hover:bg-cream/80 hover:border-sunshine'
              }`}
            >
              {/* Step Number Circle */}
              <div
                className={`relative z-10 w-8 h-8 md:w-9 md:h-9 rounded-full flex items-center justify-center font-extrabold text-xs md:text-sm shadow-xs shrink-0 ${markerColor}`}
              >
                {step.step_number}
              </div>

              {/* Step Content */}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-[10px] md:text-xs font-extrabold px-2 py-0.5 rounded-full border ${badgeBg}`}
                    >
                      {step.action_badge}
                    </span>
                    <h4 className="font-bold text-navy text-sm md:text-base leading-snug">
                      {step.title}
                    </h4>
                  </div>

                  {step.fare_note && (
                    <span className="text-[11px] md:text-xs font-extrabold text-navy bg-white px-2.5 py-0.5 rounded-full border border-navy/15 shadow-2xs whitespace-nowrap">
                      {step.fare_note}
                    </span>
                  )}
                </div>

                <p className="text-xs md:text-sm text-navy/80 leading-relaxed mt-1">
                  {step.description}
                </p>

                {/* Focus on Map pill */}
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectStep && onSelectStep(step);
                    }}
                    className="inline-flex items-center gap-1.5 text-[11px] font-bold text-navy hover:text-coral transition-colors bg-white/80 hover:bg-white px-2.5 py-1 rounded-full border border-navy/10"
                  >
                    <span>🧭</span>
                    <span>Show on Road Map</span>
                  </button>
                  {isMetro && (
                    <span className="text-[10px] font-semibold text-mint bg-mint/15 px-2 py-0.5 rounded-full">
                      ✓ Reserved Women's Coach 1
                    </span>
                  )}
                  {isAuto && (
                    <span className="text-[10px] font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                      ✓ Official Delhi Auto Fare Norms
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
