import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, Sparkles, Navigation, Lightbulb, MapPin, ShieldCheck, Heart } from 'lucide-react';

import { useUserPrefs } from './context/UserPrefsContext';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import { streamChatWithSaathi } from './services/sseClient';
import { fetchDirectPlan } from './services/api';
import { JourneyData, JourneyOption, AgentStatusStep } from './types';

import { Header } from './components/Header';
import { SaathiMascot } from './components/SaathiMascot';
import { RoutePlannerBar } from './components/RoutePlannerBar';
import { VoiceOrb } from './components/VoiceOrb';
import { AgentStatusTicker } from './components/AgentStatusTicker';
import { CompareStrip } from './components/CompareStrip';
import { DeskTabs, DeskCategory } from './components/DeskTabs';
import { WomenSafetyBanner } from './components/WomenSafetyBanner';
import { CabsDeskCard } from './components/CabsDeskCard';
import { JourneyCard } from './components/JourneyCard';
import { MapView } from './components/MapView';
import { VisualRoadmap } from './components/VisualRoadmap';
import { NavigationMode } from './components/NavigationMode';
import { VisionModal } from './components/VisionModal';
import { OnboardingModal } from './components/OnboardingModal';
import { StatusPage } from './components/StatusPage';

export const App: React.FC = () => {
  const { prefs, updatePrefs } = useUserPrefs();

  // Speech Recognition & Synthesis
  const {
    isListening,
    transcript,
    startListening,
    stopListening,
    error: speechError,
  } = useSpeechRecognition(prefs.language);

  const {
    isSpeaking,
    isMuted,
    rate: speechRate,
    setRate: setSpeechRate,
    speak,
    repeat,
    toggleMute,
  } = useSpeechSynthesis(prefs.language);

  // Agent & Journey State
  const [journeyData, setJourneyData] = useState<JourneyData | null>(null);
  const [selectedOption, setSelectedOption] = useState<JourneyOption | null>(null);
  const [activeStep, setActiveStep] = useState<any | null>(null);
  const [activeDesk, setActiveDesk] = useState<DeskCategory>('all');
  const [agentSteps, setAgentSteps] = useState<AgentStatusStep[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lastSpokenResponse, setLastSpokenResponse] = useState<string>('');
  const [chatHistory, setChatHistory] = useState<Array<{ role: string; content: string }>>([]);

  // Modals
  const [showVisionModal, setShowVisionModal] = useState(false);
  const [showNavigationModal, setShowNavigationModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(!prefs.hasCompletedOnboarding);

  // When speech recognition produces a final transcript after mic stops
  useEffect(() => {
    if (!isListening && transcript && transcript.trim().length > 3) {
      handleUserQuery(transcript.trim());
    }
  }, [isListening, transcript]);

  // Language Switch Voice Feedback
  const handleLanguageSwitch = (lang: 'English' | 'Hindi' | 'Hinglish') => {
    // If a route option is currently selected and has a localized verdict, speak that!
    if (selectedOption?.saathi_verdicts && selectedOption.saathi_verdicts[lang]) {
      const routeMsg = selectedOption.saathi_verdicts[lang]!;
      setLastSpokenResponse(routeMsg);
      speak(routeMsg);
      return;
    }

    // Otherwise speak real-time language greeting
    let greeting = '';
    if (lang === 'Hindi') {
      greeting = 'नमस्ते! मैं साथी हूँ, अब हम हिन्दी में बात करेंगे। आप कहाँ जाना चाहते हैं?';
    } else if (lang === 'English') {
      greeting = 'Hello! Sahi Safar is ready to assist you in English. Where would you like to go?';
    } else {
      greeting = 'Haanji! Ab hum Hinglish mein baat karenge. Aap kahan jaana chahte hain?';
    }
    setLastSpokenResponse(greeting);
    speak(greeting);
  };

  // Direct Plan from From/To Search Bar
  const handleDirectRoutePlan = async (origin: string, destination: string) => {
    setIsLoading(true);
    setAgentSteps([
      { step: 'geocoding', message: `Resolving '${origin}' and '${destination}'...` },
      { step: 'routing', message: 'Checking DMRC Metro, DTC Buses and Ola/Uber/Rapido desks...' },
    ]);

    try {
      const pref = prefs.isWomanCommuter ? 'safest_women' : prefs.preference;
      const data = await fetchDirectPlan(origin, destination, pref, prefs.language);
      setJourneyData(data);
      let defaultPick: JourneyOption | null = null;
      if (data.options && data.options.length > 0) {
        // If women's mode active, select women safety pick
        defaultPick = prefs.isWomanCommuter && data.women_safety_pick
          ? data.women_safety_pick
          : data.options[0];
        setSelectedOption(defaultPick);
      }

      // Multilingual voice summary announcement
      let spokenMsg = '';
      if (defaultPick?.saathi_verdicts && defaultPick.saathi_verdicts[prefs.language]) {
        spokenMsg = defaultPick.saathi_verdicts[prefs.language]!;
      } else if (defaultPick?.saathi_verdict) {
        spokenMsg = defaultPick.saathi_verdict;
      } else if (prefs.isWomanCommuter) {
        if (prefs.language === 'Hindi') {
          spokenMsg = `${origin} से ${destination} का सुरक्षित रूट तैयार है! महिला सुरक्षा के लिए मेट्रो का पहला कोच या डीटीसी बस पिंक पास सबसे बेहतर है।`;
        } else if (prefs.language === 'English') {
          spokenMsg = `Route found for ${origin} to ${destination}! For women's safety, DMRC Metro reserved coach 1 or DTC Bus Pink Pass is recommended.`;
        } else {
          spokenMsg = `${origin} se ${destination} ka safe route taiyaar hai! Women safety ke liye Metro reserved coach ya DTC pink pass best hai.`;
        }
      } else {
        if (prefs.language === 'Hindi') {
          spokenMsg = `मैंने ${origin} से ${destination} के सभी रूट्स चेक कर लिए हैं। सबसे तेज़ और सस्ता विकल्प स्क्रीन पर है।`;
        } else if (prefs.language === 'English') {
          spokenMsg = `I have calculated all transit routes from ${origin} to ${destination}. The best verified options are on your screen.`;
        } else {
          spokenMsg = `Maine ${origin} se ${destination} ke saare routes check kar liye hain! Sabse sasta aur tez route screen par hai.`;
        }
      }
      setLastSpokenResponse(spokenMsg);
      speak(spokenMsg);
    } catch (e: any) {
      console.error('Plan error:', e);
      setAgentSteps((prev) => [...prev, { step: 'error', message: `Route calculation notice: ${e.message}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  // Conversational AI Turn via Voice Orb
  const handleUserQuery = async (queryText: string) => {
    setIsLoading(true);
    setAgentSteps([]);
    setLastSpokenResponse('');

    const newHistory = [...chatHistory, { role: 'user', content: queryText }];
    setChatHistory(newHistory);

    await streamChatWithSaathi(queryText, newHistory, prefs, {
      onStatus: (data) => {
        setAgentSteps((prev) => [...prev, { step: data.step, message: data.message }]);
      },
      onToolCall: (data) => {
        setAgentSteps((prev) => [
          ...prev,
          { step: 'tool_execution', message: data.status, tool: data.tool, status: data.status },
        ]);
      },
      onJourneyOptions: (data) => {
        setJourneyData(data);
        if (data.options && data.options.length > 0) {
          const defaultPick = prefs.isWomanCommuter && data.women_safety_pick
            ? data.women_safety_pick
            : data.options[0];
          setSelectedOption(defaultPick);
        }
      },
      onFinalText: (data) => {
        setLastSpokenResponse(data.text);
        speak(data.text);
        setChatHistory((prev) => [...prev, { role: 'assistant', content: data.text }]);
      },
      onDone: () => {
        setIsLoading(false);
      },
      onError: (err) => {
        setIsLoading(false);
        setAgentSteps((prev) => [
          ...prev,
          { step: 'error', message: `Saathi connection notice: ${err.message}` },
        ]);
      },
    });
  };

  // Filtered options based on selected desk tab
  const getFilteredOptions = () => {
    if (!journeyData || !journeyData.options) return [];
    if (activeDesk === 'all') return journeyData.options;
    if (activeDesk === 'women_safety') {
      return journeyData.options.filter((o) => o.is_women_safety_pick);
    }
    return journeyData.options.filter((o) => o.category === activeDesk);
  };

  const filteredOptions = getFilteredOptions();

  // Counts for desk tabs
  const deskCounts = {
    all: journeyData?.options?.length || 0,
    public_transit: journeyData?.options?.filter((o) => o.category === 'public_transit').length || 0,
    cabs_and_bikes: (journeyData?.options?.filter((o) => o.category === 'cabs_and_bikes').length || 0) + (journeyData?.deeplinks ? 1 : 0),
    road_mobility: journeyData?.options?.filter((o) => o.category === 'road_mobility').length || 0,
    hasWomenPick: Boolean(journeyData?.women_safety_pick),
  };

  return (
    <div className="min-h-screen bg-cream text-navy flex flex-col relative selection:bg-sunshine selection:text-navy">
      {/* Joyful Animated Ambient Gradient Blobs (No dark mode!) */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <motion.div
          animate={{ x: [-20, 20, -20], y: [-15, 15, -15] }}
          transition={{ repeat: Infinity, duration: 12, ease: 'easeInOut' }}
          className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-sunshine/20 blur-3xl"
        />
        <motion.div
          animate={{ x: [25, -25, 25], y: [20, -20, 20] }}
          transition={{ repeat: Infinity, duration: 14, ease: 'easeInOut' }}
          className="absolute top-1/3 -right-24 w-80 h-80 rounded-full bg-peach/30 blur-3xl"
        />
        <motion.div
          animate={{ x: [-15, 15, -15], y: [15, -15, 15] }}
          transition={{ repeat: Infinity, duration: 16, ease: 'easeInOut' }}
          className="absolute bottom-10 left-10 w-96 h-96 rounded-full bg-mint/15 blur-3xl"
        />
      </div>

      {/* Main App Header */}
      <Header
        onOpenVision={() => setShowVisionModal(true)}
        onOpenStatus={() => setShowStatusModal(true)}
        isMuted={isMuted}
        onToggleMute={toggleMute}
        speechRate={speechRate}
        onChangeRate={setSpeechRate}
        onLanguageChange={handleLanguageSwitch}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-4 md:py-6">
        {/* Hero Banner with Animated Mascot */}
        <section className="text-center mb-4">
          <div className="flex items-center justify-center gap-3 mb-2">
            <SaathiMascot isThinking={isLoading} isSpeaking={isSpeaking} size="md" />
            <div className="text-left">
              <h1 className="font-display font-extrabold text-2xl md:text-3xl text-navy tracking-tight leading-tight">
                Dilli Mein Kahan Jaana Hai?
              </h1>
              <p className="text-xs md:text-sm text-navy/70">
                Track current location • Compare Metro, Buses, Autos & Ola/Uber/Rapido • Women's Safety Pick
              </p>
            </div>
          </div>
        </section>

        {/* Origin & Destination Search Bar with GPS Current Location */}
        <RoutePlannerBar
          onPlan={handleDirectRoutePlan}
          isLoading={isLoading}
          initialOrigin={journeyData?.origin?.name || ''}
          initialDestination={journeyData?.destination?.name || ''}
        />

        {/* Big Central Voice Orb */}
        <VoiceOrb
          isListening={isListening}
          onStartListening={startListening}
          onStopListening={stopListening}
          onSubmitText={handleUserQuery}
          isLoading={isLoading}
          currentTranscript={transcript}
        />

        {/* Speech Error Banner if any */}
        {speechError && (
          <div className="max-w-md mx-auto my-2 p-3 bg-coral/10 border border-coral/30 rounded-2xl text-xs text-coral text-center font-medium">
            {speechError}
          </div>
        )}

        {/* Live Agent Thinking Ticker */}
        {isLoading && <AgentStatusTicker steps={agentSteps} />}

        {/* Spoken Response Banner */}
        <AnimatePresence>
          {lastSpokenResponse && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-3xl p-4 md:p-5 my-4 border-2 border-sunshine shadow-joyful flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <span className="p-2 rounded-full bg-sunshine text-navy shrink-0 mt-0.5">
                  <Sparkles className="w-5 h-5 text-navy" />
                </span>
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wide text-coral block mb-0.5">
                    Saathi's Spoken Answer ({prefs.language})
                  </span>
                  <p className="text-sm md:text-base font-semibold text-navy leading-relaxed">
                    "{lastSpokenResponse}"
                  </p>
                </div>
              </div>
              <button
                onClick={repeat}
                title="Repeat voice reply"
                className="p-2 rounded-full bg-cream hover:bg-sunshine/40 text-navy transition-all shadow-2xs shrink-0 active:scale-95"
                aria-label="Repeat voice reply"
              >
                <Volume2 className="w-5 h-5 text-mint" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Women's Safety Recommendation Banner (when women mode is active or pick is available) */}
        {journeyData && journeyData.women_safety_pick && (prefs.isWomanCommuter || activeDesk === 'women_safety') && (
          <WomenSafetyBanner
            safeOption={journeyData.women_safety_pick}
            onSelect={(o) => setSelectedOption(o)}
            onStartNavigation={(o) => {
              setSelectedOption(o);
              setShowNavigationModal(true);
            }}
          />
        )}

        {/* Multi-Desk Categorized Navigation Tabs */}
        {journeyData && (
          <DeskTabs
            activeDesk={activeDesk}
            onSelectDesk={(desk) => setActiveDesk(desk)}
            counts={deskCounts}
          />
        )}

        {/* Quick Compare Strip (Cheapest vs Fastest vs Less Walking) */}
        {journeyData && journeyData.options && (
          <CompareStrip
            options={journeyData.options.slice(0, 4)}
            selectedOptionId={selectedOption?.id || ''}
            onSelectOption={(id) => {
              const matched = journeyData.options.find((o) => o.id === id);
              if (matched) setSelectedOption(matched);
            }}
          />
        )}

        {/* Interactive Map & Route Display with Numbered Waypoint Markers */}
        {journeyData && selectedOption && (
          <MapView
            selectedOption={selectedOption}
            originCoords={journeyData.origin}
            destCoords={journeyData.destination}
            activeStep={activeStep}
            googleMapsUrl={journeyData.google_maps_url}
            onSelectStep={(s) => setActiveStep(s)}
          />
        )}

        {/* Step-by-Step Visual Roadmap Journey Guide */}
        {journeyData && selectedOption && (
          <VisualRoadmap
            steps={selectedOption.roadmap_steps}
            nearestMetro={journeyData.nearest_origin_metro}
            googleMapsUrl={journeyData.google_maps_url}
            activeStepNumber={activeStep?.step_number}
            onSelectStep={(s) => setActiveStep(s)}
            optionTitle={selectedOption.title}
          />
        )}

        {/* Cabs Desk (Ola • Uber • Rapido) */}
        {journeyData && (activeDesk === 'cabs_and_bikes' || activeDesk === 'all') && (
          <CabsDeskCard
            originName={journeyData.origin?.name || 'Origin'}
            destinationName={journeyData.destination?.name || 'Destination'}
            distanceKm={journeyData.direct_distance_km || 5.0}
            deeplinks={journeyData.deeplinks as any}
          />
        )}

        {/* Journey Option Cards */}
        {journeyData && filteredOptions.length > 0 && (
          <div className="my-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display font-bold text-lg text-navy flex items-center gap-2">
                <span>
                  {activeDesk === 'public_transit'
                    ? '🚆 Public Transit (Metro & Buses)'
                    : activeDesk === 'cabs_and_bikes'
                    ? '🚖 Cabs & Bike Rides'
                    : activeDesk === 'road_mobility'
                    ? '🛺 Road & Shared Mobility'
                    : activeDesk === 'women_safety'
                    ? "🛡️ Women's Safety Pick"
                    : '🌟 All Verified Journeys'}
                </span>
              </h2>
              <span className="text-xs font-semibold text-navy/60 bg-white px-2.5 py-1 rounded-full border border-sunshine/40 shadow-2xs">
                {filteredOptions.length} options
              </span>
            </div>

            <div className="space-y-3">
              {filteredOptions.map((opt) => (
                <JourneyCard
                  key={opt.id}
                  option={opt}
                  isSelected={selectedOption?.id === opt.id}
                  onSelect={(o) => setSelectedOption(o)}
                  onStartNavigation={(o) => {
                    setSelectedOption(o);
                    setShowNavigationModal(true);
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {/* Local Street Tips Card */}
        {journeyData && journeyData.local_tips && journeyData.local_tips.length > 0 && (
          <div className="bg-white rounded-3xl p-5 my-6 border border-sunshine/40 shadow-sm">
            <div className="flex items-center gap-2 mb-2 text-navy font-display font-bold text-sm">
              <Lightbulb className="w-4 h-4 text-sunshine" />
              <span>Street-Smart Delhi Tips (Local Knowledge):</span>
            </div>
            <ul className="text-xs text-navy/80 space-y-1.5 pl-5 list-disc">
              {journeyData.local_tips.map((tip, idx) => (
                <li key={idx} className="leading-relaxed">
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-sunshine/30 bg-white/70 py-6 px-4 text-center text-xs text-navy/70">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-navy">Sahi Safar</span>
            <span>• Open-Source (MIT License)</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="bg-emerald-50 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full font-medium text-[11px]">
              Verified GTFS & Fare Tables
            </span>
            <span className="bg-purple-50 text-purple-800 border border-purple-300 px-2 py-0.5 rounded-full font-medium text-[11px]">
              Women's Safety Mode
            </span>
            <span className="bg-blue-50 text-blue-800 border border-blue-300 px-2 py-0.5 rounded-full font-medium text-[11px]">
              Ola • Uber • Rapido Desk
            </span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      {showVisionModal && (
        <VisionModal
          onClose={() => setShowVisionModal(false)}
          onSpeak={(text) => speak(text)}
        />
      )}

      {showNavigationModal && selectedOption && (
        <NavigationMode
          option={selectedOption}
          onClose={() => setShowNavigationModal(false)}
          onSpeak={(text) => speak(text)}
        />
      )}

      {showStatusModal && <StatusPage onClose={() => setShowStatusModal(false)} />}

      {showOnboarding && <OnboardingModal onComplete={() => setShowOnboarding(false)} />}
    </div>
  );
};
