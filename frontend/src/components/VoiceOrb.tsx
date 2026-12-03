import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Mic, MicOff, Send, Sparkles } from 'lucide-react';
import { useAudioWaveform } from '../hooks/useAudioWaveform';

interface VoiceOrbProps {
  isListening: boolean;
  onStartListening: () => void;
  onStopListening: () => void;
  onSubmitText: (query: string) => void;
  isLoading: boolean;
  currentTranscript: string;
}

export const VoiceOrb: React.FC<VoiceOrbProps> = ({
  isListening,
  onStartListening,
  onStopListening,
  onSubmitText,
  isLoading,
  currentTranscript,
}) => {
  const [inputText, setInputText] = useState('');
  const waveformLevels = useAudioWaveform(isListening);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputText.trim()) {
      onSubmitText(inputText.trim());
      setInputText('');
    }
  };

  const handleChipClick = (chipQuery: string) => {
    onSubmitText(chipQuery);
  };

  return (
    <div className="flex flex-col items-center justify-center my-6 text-center max-w-xl mx-auto px-4">
      {/* Central Pulsing Voice Orb */}
      <div className="relative mb-6 flex items-center justify-center">
        {/* Outer glowing ripple ring */}
        <motion.div
          animate={{
            scale: isListening ? [1, 1.25, 1] : isLoading ? [1, 1.15, 1] : [1, 1.05, 1],
            opacity: isListening ? [0.6, 0.2, 0.6] : 0.4,
          }}
          transition={{ repeat: Infinity, duration: isListening ? 1.2 : 2.5, ease: 'easeInOut' }}
          className="absolute w-44 h-44 rounded-full bg-sunshine/40 blur-xl pointer-events-none"
        />

        {/* Voice Orb Button */}
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.95 }}
          onClick={isListening ? onStopListening : onStartListening}
          disabled={isLoading}
          aria-label={isListening ? 'Stop listening' : 'Start speaking with Saathi'}
          className={`relative z-10 w-32 h-32 rounded-full flex flex-col items-center justify-center shadow-joyful border-4 border-white transition-all cursor-pointer ${
            isListening
              ? 'bg-gradient-to-tr from-coral to-sunshine text-navy'
              : isLoading
              ? 'bg-gradient-to-tr from-sunshine via-peach to-lilac text-navy'
              : 'bg-gradient-to-tr from-sunshine via-sunshine to-peach text-navy'
          }`}
        >
          {isListening ? (
            <>
              {/* Dynamic Live Audio Waveform Bars */}
              <div className="flex items-center gap-1.5 h-10 mb-1">
                {waveformLevels.map((lvl, idx) => (
                  <motion.div
                    key={idx}
                    animate={{ height: `${Math.max(8, lvl * 36)}px` }}
                    transition={{ duration: 0.08 }}
                    className="w-2 rounded-full bg-navy"
                  />
                ))}
              </div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-navy">Listening...</span>
            </>
          ) : isLoading ? (
            <>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
                className="w-8 h-8 rounded-full border-3 border-navy border-t-transparent mb-1"
              />
              <span className="text-[11px] font-bold text-navy">Thinking...</span>
            </>
          ) : (
            <>
              <Mic className="w-10 h-10 text-navy mb-1" />
              <span className="text-xs font-bold text-navy">Tap & Speak</span>
            </>
          )}
        </motion.button>
      </div>

      {/* Transcript or Instructions */}
      <div className="min-h-[32px] mb-4 flex items-center justify-center">
        {isListening ? (
          <p className="text-sm font-medium text-navy bg-white/80 px-4 py-1.5 rounded-full border border-sunshine shadow-xs animate-pulse">
            "{currentTranscript || 'Bolte rahiye, Saathi sun raha hai...'}"
          </p>
        ) : (
          <p className="text-xs md:text-sm text-navy/70">
            Boliye: <span className="font-semibold text-navy">"Mujhe Connaught Place se AIIMS jaana hai, sabse sasta"</span>
          </p>
        )}
      </div>

      {/* Text Input Search Bar Fallback */}
      <form onSubmit={handleSubmit} className="w-full relative mb-4">
        <div className="relative flex items-center">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type your route (e.g. Rajiv Chowk to AIIMS)..."
            disabled={isLoading}
            className="w-full pl-5 pr-12 py-3.5 rounded-full bg-white border-2 border-sunshine/70 focus:border-navy focus:outline-hidden text-sm md:text-base text-navy placeholder:text-navy/40 shadow-sm transition-all"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isLoading}
            aria-label="Send query"
            className="absolute right-2 p-2.5 rounded-full bg-sunshine hover:bg-sunshine/80 text-navy disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm active:scale-95"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>

      {/* Quick Suggestion Chips */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 w-full">
        {[
          { label: 'CP to AIIMS (Sabse Sasta)', query: 'Mujhe Connaught Place se AIIMS jaana hai, sabse sasta, aur zyada chalna nahi hai.' },
          { label: 'Hauz Khas to Noida', query: 'Hauz Khas to Noida Sector 18 fastest metro' },
          { label: 'Less Walking Route', query: 'CP to AIIMS with minimum walking' },
          { label: 'Isse bhi sasta?', query: 'Isse bhi sasta koi bus ya direct route hai?' },
        ].map((chip, idx) => (
          <button
            key={idx}
            onClick={() => handleChipClick(chip.query)}
            disabled={isLoading}
            className="text-[11px] md:text-xs font-semibold px-3 py-1.5 rounded-full bg-white hover:bg-sunshine/30 text-navy border border-sunshine/50 shadow-2xs transition-all active:scale-95 disabled:opacity-50"
          >
            <Sparkles className="w-3 h-3 inline mr-1 text-sunshine" />
            {chip.label}
          </button>
        ))}
      </div>
    </div>
  );
};
