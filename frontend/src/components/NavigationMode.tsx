import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Volume2, ArrowRight, ArrowLeft, CheckCircle, Navigation } from 'lucide-react';
import { JourneyOption } from '../types';
import { ProvenanceBadge } from './ProvenanceBadge';
import { useUserPrefs } from '../context/UserPrefsContext';

interface NavigationModeProps {
  option: JourneyOption;
  onClose: () => void;
  onSpeak: (text: string) => void;
}

export const NavigationMode: React.FC<NavigationModeProps> = ({
  option,
  onClose,
  onSpeak,
}) => {
  const { prefs } = useUserPrefs();
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  // Use rich roadmap_steps if available, otherwise legs
  const hasRoadmap = Boolean(option.roadmap_steps && option.roadmap_steps.length > 0);
  const roadmapSteps = option.roadmap_steps || [];
  const legs = option.legs;
  const totalSteps = hasRoadmap ? roadmapSteps.length : legs.length;

  const currentRoadmapStep = hasRoadmap ? roadmapSteps[currentStepIndex] : null;
  const currentLeg = !hasRoadmap ? legs[currentStepIndex] : null;

  // Auto-speak instructions when advancing steps in user's preferred language
  useEffect(() => {
    const isHindi = prefs.language === 'Hindi';
    const stepPrefix = isHindi ? `चरण ${currentStepIndex + 1}: ` : `Step ${currentStepIndex + 1}: `;
    if (currentRoadmapStep) {
      onSpeak(`${stepPrefix}${currentRoadmapStep.title}. ${currentRoadmapStep.description}`);
    } else if (currentLeg) {
      onSpeak(`${stepPrefix}${currentLeg.instructions}`);
    }
  }, [currentStepIndex, currentRoadmapStep, currentLeg, onSpeak, prefs.language]);

  const handleNext = () => {
    if (currentStepIndex < totalSteps - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-navy/60 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="w-full max-w-lg bg-cream rounded-4xl p-6 shadow-2xl border-4 border-sunshine relative flex flex-col max-h-[90vh]"
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between pb-3 border-b border-sunshine/40">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-full bg-sunshine text-navy">
              <Navigation className="w-5 h-5 animate-pulse" />
            </span>
            <div>
              <h3 className="font-display font-extrabold text-lg text-navy">
                {prefs.language === 'Hindi' ? 'चरण-दर-चरण रोड गाइड' : 'Turn-by-Turn Road Guide'}
              </h3>
              <p className="text-xs text-navy/70">
                {prefs.language === 'Hindi'
                  ? `कदम ${currentStepIndex + 1} / ${totalSteps} • ${option.title}`
                  : `Step ${currentStepIndex + 1} of ${totalSteps} • ${option.title}`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Exit navigation mode"
            className="p-2 rounded-full bg-white hover:bg-coral/20 text-navy transition-all border border-sunshine/40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2.5 bg-white rounded-full my-4 overflow-hidden border border-sunshine/40">
          <motion.div
            animate={{ width: `${((currentStepIndex + 1) / totalSteps) * 100}%` }}
            transition={{ duration: 0.4 }}
            className="h-full bg-gradient-to-r from-sunshine to-mint rounded-full"
          />
        </div>

        {/* Big Current Step Card */}
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-sunshine/50 my-auto text-center">
          {currentRoadmapStep ? (
            <>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sunshine/20 mb-3 border border-sunshine/40">
                <span className="w-2 h-2 rounded-full bg-mint" />
                <span className="text-xs font-extrabold text-navy uppercase tracking-wide">
                  {currentRoadmapStep.action_badge || currentRoadmapStep.type.toUpperCase()}
                </span>
              </div>

              <h4 className="font-display font-bold text-xl md:text-2xl text-navy mb-2">
                {currentRoadmapStep.title}
              </h4>

              <p className="text-sm md:text-base font-semibold text-navy/90 leading-relaxed bg-cream/70 p-4 rounded-2xl mb-3 border border-sunshine/30 text-left">
                "{currentRoadmapStep.description}"
              </p>

              {currentRoadmapStep.fare_note && (
                <div className="bg-sunshine/25 text-navy font-bold text-xs p-2.5 rounded-xl border border-sunshine/50 mb-3 text-left">
                  {currentRoadmapStep.fare_note}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold text-navy/70 mb-2">
                {currentRoadmapStep.duration_mins && <span>⏱️ ~{currentRoadmapStep.duration_mins} mins</span>}
                <span>• 📍 Lat: {currentRoadmapStep.coords[0].toFixed(4)}, Lon: {currentRoadmapStep.coords[1].toFixed(4)}</span>
              </div>
            </>
          ) : currentLeg ? (
            <>
              <div className="inline-block p-4 rounded-full bg-sunshine/20 mb-3">
                <span className="text-sm font-extrabold text-navy uppercase tracking-wide">
                  {currentLeg.mode.toUpperCase()}
                </span>
              </div>

              <h4 className="font-display font-bold text-2xl text-navy mb-2">
                {currentLeg.from_name}
                <span className="text-sunshine font-sans mx-2">→</span>
                {currentLeg.to_name}
              </h4>

              <p className="text-base font-semibold text-navy/90 leading-relaxed bg-cream/70 p-4 rounded-2xl mb-4 border border-sunshine/30">
                "{currentLeg.instructions}"
              </p>

              <div className="flex items-center justify-center gap-4 text-xs font-bold text-navy/70 mb-2">
                <span>Duration: {currentLeg.duration_mins} mins</span>
                <span>•</span>
                <span>Distance: {currentLeg.distance_km} km</span>
                {currentLeg.fare > 0 && (
                  <>
                    <span>•</span>
                    <span>Fare: ₹{currentLeg.fare}</span>
                  </>
                )}
              </div>
              <ProvenanceBadge type={currentLeg.provenance} size="md" />
            </>
          ) : null}
        </div>

        {/* Hands-free Voice Hint */}
        <div className="text-center my-3">
          <p className="text-xs text-navy/60 font-medium">
            {prefs.language === 'Hindi' ? (
              <span>🎤 बोलें: <strong className="text-navy">"अगला कदम"</strong> या <strong className="text-navy">"Next step"</strong> आगे बढ़ने के लिए!</span>
            ) : (
              <span>🎤 Voice Command: Say <strong className="text-navy">"I got off"</strong> or <strong className="text-navy">"Next step"</strong> to advance!</span>
            )}
          </p>
        </div>

        {/* Bottom Navigation Buttons */}
        <div className="flex items-center gap-3 pt-3 border-t border-sunshine/40">
          <button
            onClick={handlePrev}
            disabled={currentStepIndex === 0}
            className="flex-1 py-3 px-4 rounded-2xl bg-white border border-sunshine/60 font-bold text-sm text-navy disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{prefs.language === 'Hindi' ? 'पिछला' : 'Previous'}</span>
          </button>

          <button
            onClick={() => {
              const isHindi = prefs.language === 'Hindi';
              const stepPrefix = isHindi ? `चरण ${currentStepIndex + 1}: ` : `Step ${currentStepIndex + 1}: `;
              if (currentRoadmapStep) {
                onSpeak(`${stepPrefix}${currentRoadmapStep.title}. ${currentRoadmapStep.description}`);
              } else if (currentLeg) {
                onSpeak(`${stepPrefix}${currentLeg.instructions}`);
              }
            }}
            aria-label="Repeat spoken instruction"
            className="p-3 rounded-2xl bg-white border border-sunshine/60 text-navy hover:bg-sunshine/20 active:scale-95 transition-all shadow-xs"
          >
            <Volume2 className="w-5 h-5 text-mint" />
          </button>

          {currentStepIndex === totalSteps - 1 ? (
            <button
              onClick={onClose}
              className="flex-1 py-3 px-4 rounded-2xl bg-mint text-white font-bold text-sm flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all"
            >
              <CheckCircle className="w-4 h-4" />
              <span>{prefs.language === 'Hindi' ? 'पहुंच गए!' : 'Arrived!'}</span>
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="flex-1 py-3 px-4 rounded-2xl bg-sunshine hover:bg-sunshine/90 text-navy font-bold text-sm flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all"
            >
              <span>{prefs.language === 'Hindi' ? 'अगला कदम' : 'Next Step'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};
