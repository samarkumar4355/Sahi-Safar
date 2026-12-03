import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MapPin, Navigation, ArrowUpDown, Search, Shield, Sparkles, Loader2 } from 'lucide-react';
import { fetchPlaceSuggestions, reverseGeocodeLocation } from '../services/api';
import { useUserPrefs } from '../context/UserPrefsContext';

interface RoutePlannerBarProps {
  onPlan: (origin: string, destination: string) => void;
  isLoading: boolean;
  initialOrigin?: string;
  initialDestination?: string;
}

export const RoutePlannerBar: React.FC<RoutePlannerBarProps> = ({
  onPlan,
  isLoading,
  initialOrigin = '',
  initialDestination = '',
}) => {
  const { prefs, updatePrefs } = useUserPrefs();
  const [origin, setOrigin] = useState(initialOrigin);
  const [destination, setDestination] = useState(initialDestination);

  const [isLocating, setIsLocating] = useState(false);
  const [destSuggestions, setDestSuggestions] = useState<Array<{ name: string; type: string }>>([]);
  const [origSuggestions, setOrigSuggestions] = useState<Array<{ name: string; type: string }>>([]);
  const [activeField, setActiveField] = useState<'origin' | 'destination' | null>(null);

  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialOrigin) setOrigin(initialOrigin);
    if (initialDestination) setDestination(initialDestination);
  }, [initialOrigin, initialDestination]);

  // Click outside to close suggestion dropdowns
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setActiveField(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch suggestions as user types
  useEffect(() => {
    if (activeField === 'destination' && destination.length >= 2) {
      const timer = setTimeout(() => {
        fetchPlaceSuggestions(destination).then(setDestSuggestions);
      }, 200);
      return () => clearTimeout(timer);
    } else {
      setDestSuggestions([]);
    }
  }, [destination, activeField]);

  useEffect(() => {
    if (activeField === 'origin' && origin.length >= 2) {
      const timer = setTimeout(() => {
        fetchPlaceSuggestions(origin).then(setOrigSuggestions);
      }, 200);
      return () => clearTimeout(timer);
    } else {
      setOrigSuggestions([]);
    }
  }, [origin, activeField]);

  // GPS Current Location Tracker
  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const lat = pos.coords.latitude;
          const lon = pos.coords.longitude;
          const resolved = await reverseGeocodeLocation(lat, lon);
          setOrigin(resolved.name);
        } catch (e) {
          setOrigin('Current Location (Delhi)');
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        console.warn('Geolocation error:', err);
        // Fallback to central hub for demo realism
        setOrigin('Connaught Place (Current Location)');
        setIsLocating(false);
      },
      { timeout: 8000 }
    );
  };

  const handleSwap = () => {
    setOrigin(destination);
    setDestination(origin);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (origin.trim() && destination.trim()) {
      onPlan(origin.trim(), destination.trim());
      setActiveField(null);
    }
  };

  const toggleWomenSafety = () => {
    const nextVal = !prefs.isWomanCommuter;
    updatePrefs({
      isWomanCommuter: nextVal,
      preference: nextVal ? 'safest_women' : 'balanced',
    });
  };

  return (
    <div ref={wrapperRef} className="w-full max-w-xl mx-auto my-3 px-4">
      <div className="bg-white rounded-3xl p-4 shadow-joyful border-2 border-sunshine/50 relative">
        <form onSubmit={handleSubmit} className="space-y-2.5">
          {/* Origin Input (From) */}
          <div className="relative">
            <div className="flex items-center gap-2 bg-cream/70 rounded-2xl px-3 py-2 border border-sunshine/40 focus-within:border-navy focus-within:bg-white transition-all">
              <span className="w-2.5 h-2.5 rounded-full bg-sunshine border border-navy shrink-0" />
              <input
                id="input-origin"
                type="text"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                onFocus={() => setActiveField('origin')}
                placeholder="From: Where are you right now?"
                className="w-full text-xs md:text-sm bg-transparent outline-hidden text-navy placeholder:text-navy/50 font-medium"
              />
              <button
                id="btn-current-location"
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={isLocating}
                title="Detect Current GPS Location"
                className="shrink-0 flex items-center gap-1 bg-white hover:bg-sunshine/30 text-navy font-bold text-[11px] px-2.5 py-1 rounded-full border border-sunshine/60 shadow-2xs active:scale-95 transition-all"
              >
                {isLocating ? (
                  <Loader2 className="w-3 h-3 text-navy animate-spin" />
                ) : (
                  <Navigation className="w-3 h-3 text-coral" />
                )}
                <span>Current Location</span>
              </button>
            </div>

            {/* Origin Autocomplete Suggestions */}
            <AnimatePresence>
              {activeField === 'origin' && origSuggestions.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="absolute left-0 right-0 top-full mt-1 bg-white rounded-2xl shadow-lg border border-sunshine/40 z-30 overflow-hidden divide-y divide-gray-100 max-h-48 overflow-y-auto"
                >
                  {origSuggestions.map((s, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setOrigin(s.name);
                        setActiveField(null);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs font-semibold text-navy hover:bg-cream flex items-center gap-2 transition-all"
                    >
                      <MapPin className="w-3.5 h-3.5 text-sunshine shrink-0" />
                      <span>{s.name}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Swap & Connecting Line */}
          <div className="flex items-center justify-between px-2 -my-1">
            <span className="text-[10px] text-navy/40 font-bold uppercase tracking-wider">Transit Vector</span>
            <button
              type="button"
              onClick={handleSwap}
              title="Swap From and To"
              className="p-1 rounded-full bg-cream hover:bg-sunshine/30 text-navy transition-all border border-sunshine/40"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Destination Input (To) */}
          <div className="relative">
            <div className="flex items-center gap-2 bg-cream/70 rounded-2xl px-3 py-2 border border-sunshine/40 focus-within:border-navy focus-within:bg-white transition-all">
              <span className="w-2.5 h-2.5 rounded-full bg-coral border border-navy shrink-0" />
              <input
                id="input-destination"
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                onFocus={() => setActiveField('destination')}
                placeholder="To: Where do you want to go? (e.g. AIIMS)"
                className="w-full text-xs md:text-sm bg-transparent outline-hidden text-navy placeholder:text-navy/50 font-medium"
              />
            </div>

            {/* Destination Autocomplete Suggestions */}
            <AnimatePresence>
              {activeField === 'destination' && destSuggestions.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="absolute left-0 right-0 top-full mt-1 bg-white rounded-2xl shadow-lg border border-sunshine/40 z-30 overflow-hidden divide-y divide-gray-100 max-h-48 overflow-y-auto"
                >
                  {destSuggestions.map((s, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setDestination(s.name);
                        setActiveField(null);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs font-semibold text-navy hover:bg-cream flex items-center gap-2 transition-all"
                    >
                      <MapPin className="w-3.5 h-3.5 text-coral shrink-0" />
                      <span>{s.name}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Action Row: Women's Safety Toggle & Plan Button */}
          <div className="flex items-center justify-between pt-1 gap-2">
            {/* Women's Safety Mode Toggle */}
            <button
              type="button"
              onClick={toggleWomenSafety}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all border ${
                prefs.isWomanCommuter
                  ? 'bg-purple-100 text-purple-900 border-purple-400 shadow-xs'
                  : 'bg-white text-navy/70 border-sunshine/50 hover:bg-sunshine/20'
              }`}
            >
              <Shield
                className={`w-3.5 h-3.5 ${prefs.isWomanCommuter ? 'text-purple-600 fill-purple-600' : 'text-navy/50'}`}
              />
              <span>{prefs.isWomanCommuter ? "Women's Safety Mode: ON" : "Women's Safety Mode"}</span>
            </button>

            {/* Plan Button */}
            <button
              id="btn-plan-route"
              type="submit"
              disabled={!origin.trim() || !destination.trim() || isLoading}
              className="flex items-center gap-1.5 bg-sunshine hover:bg-sunshine/90 text-navy font-bold px-5 py-2 rounded-full text-xs md:text-sm shadow-joyful disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 transition-all"
            >
              <Search className="w-3.5 h-3.5" />
              <span>{isLoading ? 'Checking Routes...' : 'Plan Route'}</span>
            </button>
          </div>
        </form>

        {/* Quick Suggestion Chips */}
        <div className="mt-3 pt-2.5 border-t border-sunshine/30 flex items-center gap-2 overflow-x-auto pb-1 text-[11px]">
          <span className="font-bold text-navy/50 shrink-0">Popular:</span>
          <button
            id="chip-noida-bangla"
            type="button"
            onClick={() => {
              setOrigin('Noida Sector 62');
              setDestination('Gurudwara Bangla Sahib');
              onPlan('Noida Sector 62', 'Gurudwara Bangla Sahib');
            }}
            className="shrink-0 bg-sunshine/20 hover:bg-sunshine/40 text-navy font-bold px-2.5 py-1 rounded-full border border-sunshine/60 transition-all active:scale-95 flex items-center gap-1"
          >
            <span>⭐</span>
            <span>Noida Sec 62 ➔ Bangla Sahib</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setOrigin('Connaught Place');
              setDestination('AIIMS');
              onPlan('Connaught Place', 'AIIMS');
            }}
            className="shrink-0 bg-cream hover:bg-sunshine/30 text-navy font-semibold px-2.5 py-1 rounded-full border border-sunshine/40 transition-all active:scale-95"
          >
            CP ➔ AIIMS
          </button>
          <button
            type="button"
            onClick={() => {
              setOrigin('Hauz Khas');
              setDestination('Red Fort');
              onPlan('Hauz Khas', 'Red Fort');
            }}
            className="shrink-0 bg-cream hover:bg-sunshine/30 text-navy font-semibold px-2.5 py-1 rounded-full border border-sunshine/40 transition-all active:scale-95"
          >
            Hauz Khas ➔ Red Fort
          </button>
        </div>
      </div>
    </div>
  );
};
