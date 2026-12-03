import React from 'react';
import { Volume2, VolumeX, Camera, Trash2, Info, Activity } from 'lucide-react';
import { SaathiMascot } from './SaathiMascot';
import { useUserPrefs } from '../context/UserPrefsContext';

interface HeaderProps {
  onOpenVision: () => void;
  onOpenStatus: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  speechRate: number;
  onChangeRate: (rate: number) => void;
  onLanguageChange?: (lang: 'English' | 'Hindi' | 'Hinglish') => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenVision,
  onOpenStatus,
  isMuted,
  onToggleMute,
  speechRate,
  onChangeRate,
  onLanguageChange,
}) => {
  const { prefs, updatePrefs, clearAllData } = useUserPrefs();

  const handleLanguageChange = (lang: 'English' | 'Hindi' | 'Hinglish') => {
    updatePrefs({ language: lang });
    onLanguageChange?.(lang);
  };

  const handleClearData = () => {
    if (window.confirm('Delete all locally stored preferences? No personal data is stored on any server.')) {
      clearAllData();
      window.location.reload();
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-cream/90 backdrop-blur-md border-b border-sunshine/30 px-4 py-2.5">
      <div className="max-w-4xl mx-auto flex items-center justify-between">
        {/* Brand & Mascot */}
        <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          <SaathiMascot size="sm" />
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display font-bold text-xl text-navy tracking-tight">Sahi Safar</span>
              <span className="bg-sunshine/40 text-navy font-semibold text-[10px] px-2 py-0.5 rounded-full border border-sunshine/60">
                Delhi-NCR
              </span>
            </div>
            <p className="text-[11px] text-navy/70 leading-none">Voice AI Mobility Companion</p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Language Selector (Always visible) */}
          <div className="flex bg-white rounded-full p-0.5 border border-sunshine/40 shadow-sm text-xs">
            {(['Hinglish', 'Hindi', 'English'] as const).map((lang) => (
              <button
                key={lang}
                onClick={() => handleLanguageChange(lang)}
                className={`px-2.5 py-1 rounded-full transition-all ${
                  prefs.language === lang
                    ? 'bg-sunshine text-navy font-bold shadow-xs'
                    : 'text-navy/75 hover:text-navy'
                }`}
              >
                {lang === 'Hinglish' ? 'Hinglish' : lang === 'Hindi' ? 'हिन्दी' : 'EN'}
              </button>
            ))}
          </div>

          {/* Women's Safety Quick Toggle */}
          <button
            onClick={() => updatePrefs({ isWomanCommuter: !prefs.isWomanCommuter, preference: !prefs.isWomanCommuter ? 'safest_women' : 'balanced' })}
            title={prefs.isWomanCommuter ? "Women's Safety Mode: ON (Reserved coaches & verified lit transit)" : "Enable Women's Safety Mode"}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all active:scale-95 shadow-sm ${
              prefs.isWomanCommuter
                ? 'bg-purple-600 text-white border-purple-600 ring-2 ring-purple-300'
                : 'bg-white text-navy/70 border-sunshine/50 hover:bg-purple-50'
            }`}
          >
            <span className="text-xs">👩</span>
            <span className="hidden sm:inline">{prefs.isWomanCommuter ? 'Women Safe: ON' : 'Women Safe'}</span>
          </button>

          {/* Camera 'Point & Ask' */}
          <button
            onClick={onOpenVision}
            title="Point & Ask: Scan bus boards & metro signs"
            className="flex items-center gap-1.5 bg-white hover:bg-peach/30 text-navy border border-sunshine/50 px-3 py-1.5 rounded-full text-xs font-semibold shadow-sm transition-all active:scale-95"
          >
            <Camera className="w-3.5 h-3.5 text-coral" />
            <span className="hidden md:inline">Point & Ask</span>
          </button>

          {/* Voice Mute Toggle */}
          <button
            onClick={onToggleMute}
            title={isMuted ? 'Unmute voice replies' : 'Mute voice replies'}
            className="p-1.5 rounded-full bg-white border border-sunshine/50 text-navy hover:bg-sunshine/20 transition-all shadow-sm active:scale-95"
            aria-label={isMuted ? 'Unmute voice' : 'Mute voice'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-coral" /> : <Volume2 className="w-4 h-4 text-mint" />}
          </button>

          {/* Speed Toggle */}
          <button
            onClick={() => onChangeRate(speechRate === 1.0 ? 1.2 : speechRate === 1.2 ? 0.9 : 1.0)}
            title="Speech speed"
            className="px-2 py-1 bg-white border border-sunshine/50 rounded-full text-[11px] font-bold text-navy hover:bg-sunshine/20 shadow-sm transition-all"
          >
            {speechRate}x
          </button>

          {/* System Status */}
          <button
            onClick={onOpenStatus}
            title="Gemma Model & GTFS Status"
            className="p-1.5 rounded-full bg-white border border-sunshine/50 text-navy hover:bg-sunshine/20 transition-all shadow-sm active:scale-95"
            aria-label="System status"
          >
            <Activity className="w-4 h-4 text-skyblue" />
          </button>

          {/* Privacy Wipe Data */}
          <button
            onClick={handleClearData}
            title="Privacy: Wipe local preferences"
            className="p-1.5 rounded-full bg-white border border-coral/30 text-coral hover:bg-coral/10 transition-all shadow-sm active:scale-95"
            aria-label="Delete my data"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
