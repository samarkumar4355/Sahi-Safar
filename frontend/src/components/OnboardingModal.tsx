import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ShieldCheck, ArrowRight, Check, HeartHandshake } from 'lucide-react';
import { SaathiMascot } from './SaathiMascot';
import { useUserPrefs } from '../context/UserPrefsContext';

interface OnboardingModalProps {
  onComplete: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ onComplete }) => {
  const [step, setStep] = useState(0);
  const { prefs, updatePrefs } = useUserPrefs();

  const handleFinish = () => {
    updatePrefs({ hasCompletedOnboarding: true });
    onComplete();
  };

  return (
    <div className="fixed inset-0 z-50 bg-navy/60 backdrop-blur-md flex items-center justify-center p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="w-full max-w-md bg-cream rounded-4xl p-6 shadow-2xl border-4 border-sunshine relative text-center"
      >
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="step0"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <SaathiMascot size="lg" />
              <h3 className="font-display font-extrabold text-2xl text-navy">Namaste! Main hoon Saathi</h3>
              <p className="text-sm text-navy/80 leading-relaxed">
                Aapka local AI mobility companion for Delhi-NCR. Powered by <strong>Gemma 4</strong> and official <strong>Delhi GTFS</strong> transit data.
              </p>
              <div className="bg-white p-3.5 rounded-2xl border border-sunshine/40 text-xs text-navy/70 text-left space-y-1.5 shadow-2xs">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-sunshine shrink-0" />
                  <span>Real Delhi Metro fares & DTC bus routes (Never hallucinated)</span>
                </div>
                <div className="flex items-center gap-2">
                  <HeartHandshake className="w-4 h-4 text-coral shrink-0" />
                  <span>Talk naturally in English, Hindi, or Hinglish</span>
                </div>
              </div>
              <button
                onClick={() => setStep(1)}
                className="w-full py-3.5 px-6 rounded-full bg-sunshine hover:bg-sunshine/90 text-navy font-bold text-sm shadow-joyful flex items-center justify-center gap-2 active:scale-95 transition-all"
              >
                <span>Aage Chalo (Next)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <h3 className="font-display font-extrabold text-xl text-navy">Choose Your Commute Style</h3>
              <p className="text-xs text-navy/70">What matters most when travelling in Delhi?</p>

              <div className="grid grid-cols-2 gap-2 text-left">
                {[
                  { id: 'cheapest', label: 'Sabse Sasta', desc: 'DTC bus & smart card discounts', color: 'border-mint' },
                  { id: 'fastest', label: 'Sabse Tez', desc: 'Direct express metro', color: 'border-coral' },
                  { id: 'less_walking', label: 'Kam Chalna', desc: 'E-rickshaws & minimal walks', color: 'border-skyblue' },
                  { id: 'balanced', label: 'Balanced', desc: 'Comfort & speed balance', color: 'border-sunshine' },
                ].map((pref) => (
                  <button
                    key={pref.id}
                    onClick={() => updatePrefs({ preference: pref.id as any })}
                    className={`p-3 rounded-2xl border-2 transition-all text-xs bg-white ${
                      prefs.preference === pref.id
                        ? 'border-navy bg-sunshine/10 shadow-sm'
                        : `${pref.color}/40 hover:border-sunshine`
                    }`}
                  >
                    <div className="font-bold text-navy flex items-center justify-between">
                      <span>{pref.label}</span>
                      {prefs.preference === pref.id && <Check className="w-3.5 h-3.5 text-navy" />}
                    </div>
                    <span className="text-[11px] text-navy/60 block mt-1">{pref.desc}</span>
                  </button>
                ))}
              </div>

              {/* Language selection */}
              <div className="bg-white p-3 rounded-2xl border border-sunshine/40 text-xs">
                <span className="font-bold text-navy block mb-2 text-left">Preferred Voice Language:</span>
                <div className="flex gap-2">
                  {(['Hinglish', 'Hindi', 'English'] as const).map((lang) => (
                    <button
                      key={lang}
                      onClick={() => updatePrefs({ language: lang })}
                      className={`flex-1 py-1.5 rounded-full font-bold transition-all ${
                        prefs.language === lang
                          ? 'bg-sunshine text-navy shadow-xs'
                          : 'bg-cream text-navy/70 hover:text-navy'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setStep(2)}
                className="w-full py-3.5 px-6 rounded-full bg-sunshine hover:bg-sunshine/90 text-navy font-bold text-sm shadow-joyful flex items-center justify-center gap-2 active:scale-95 transition-all"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <div className="w-16 h-16 rounded-full bg-mint/20 border-2 border-mint text-mint flex items-center justify-center mx-auto">
                <ShieldCheck className="w-8 h-8 text-mint" />
              </div>
              <h3 className="font-display font-extrabold text-2xl text-navy">100% Privacy-First Guarantee</h3>
              <p className="text-xs text-navy/80 leading-relaxed">
                Your preferences live <strong>ONLY in your device's browser localStorage</strong>.
              </p>
              <ul className="text-xs text-navy/70 text-left bg-white p-4 rounded-2xl border border-sunshine/40 space-y-2">
                <li>• No user accounts, passwords or email required.</li>
                <li>• Zero journey history logged on the server.</li>
                <li>• Complete "Delete my data" button available anytime in the header.</li>
              </ul>
              <button
                onClick={handleFinish}
                className="w-full py-3.5 px-6 rounded-full bg-mint text-white font-extrabold text-sm shadow-joyful flex items-center justify-center gap-2 active:scale-95 transition-all"
              >
                <span>Chalo Shuru Karein! (Let's Go)</span>
                <Check className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dots indicator */}
        <div className="flex items-center justify-center gap-1.5 mt-5">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className={`w-2 h-2 rounded-full transition-all ${
                step === idx ? 'w-6 bg-sunshine' : 'bg-sunshine/30'
              }`}
            />
          ))}
        </div>
      </motion.div>
    </div>
  );
};
