import { useState, useEffect, useRef, useCallback } from 'react';

export const useSpeechSynthesis = (language: 'English' | 'Hindi' | 'Hinglish' = 'Hinglish') => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [rate, setRate] = useState(1.0);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const lastSpokenTextRef = useRef<string>('');

  // Cache and load available voices from the browser
  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    const updateVoices = () => {
      const v = window.speechSynthesis.getVoices();
      if (v && v.length > 0) {
        setVoices(v);
      }
    };

    updateVoices();
    window.speechSynthesis.onvoiceschanged = updateVoices;
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  const sanitizeForSpeech = (text: string, lang: 'English' | 'Hindi' | 'Hinglish'): string => {
    let clean = text
      .replace(/[*_#`~[\]()]/g, ' ')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/\s+/g, ' ');

    if (lang === 'Hindi') {
      clean = clean
        .replace(/₹\s*(\d+)/g, '$1 रुपये')
        .replace(/₹/g, ' रुपये ');
    } else {
      clean = clean
        .replace(/₹\s*(\d+)/g, '$1 rupees')
        .replace(/₹/g, ' rupees ');
    }
    return clean.trim();
  };

  const selectVoiceForLanguage = useCallback(
    (lang: 'English' | 'Hindi' | 'Hinglish', availableVoices: SpeechSynthesisVoice[]) => {
      if (!availableVoices || availableVoices.length === 0) return null;

      if (lang === 'Hindi') {
        // 1. Direct native Hindi voice (hi-IN, Lekha, Kalpana, Google हिन्दी)
        const directHindi = availableVoices.find(
          (v) =>
            v.lang.toLowerCase().startsWith('hi') ||
            v.name.toLowerCase().includes('hindi') ||
            v.name.toLowerCase().includes('lekha')
        );
        if (directHindi) return directHindi;

        // 2. Indian English voice fallback
        const indianVoice = availableVoices.find(
          (v) => v.lang.includes('en-IN') || v.name.toLowerCase().includes('india')
        );
        if (indianVoice) return indianVoice;
      } else if (lang === 'Hinglish') {
        // 1. Indian English voice (Rishi, Google English India, Neerja, Veena)
        const indianVoice = availableVoices.find(
          (v) => v.lang.includes('en-IN') || v.name.toLowerCase().includes('india')
        );
        if (indianVoice) return indianVoice;

        // 2. Hindi voice fallback
        const hindiVoice = availableVoices.find((v) => v.lang.toLowerCase().startsWith('hi'));
        if (hindiVoice) return hindiVoice;
      } else {
        // English: Indian English preferred for natural local transit names
        const indianVoice = availableVoices.find(
          (v) => v.lang.includes('en-IN') || v.name.toLowerCase().includes('india')
        );
        if (indianVoice) return indianVoice;

        const englishVoice = availableVoices.find((v) => v.lang.toLowerCase().startsWith('en'));
        if (englishVoice) return englishVoice;
      }

      return availableVoices[0] || null;
    },
    []
  );

  const speak = useCallback(
    (text: string) => {
      if (isMuted || !text || typeof window === 'undefined' || !window.speechSynthesis) {
        return;
      }

      window.speechSynthesis.cancel();
      lastSpokenTextRef.current = text;

      const cleanText = sanitizeForSpeech(text, language);
      const utterance = new SpeechSynthesisUtterance(cleanText);

      // Set explicit language tag so browser audio phonetics match
      utterance.lang = language === 'Hindi' ? 'hi-IN' : 'en-IN';

      // Pick matching voice
      const currentVoices = voices.length > 0 ? voices : window.speechSynthesis.getVoices();
      const bestVoice = selectVoiceForLanguage(language, currentVoices);

      if (bestVoice) {
        utterance.voice = bestVoice;
      }

      utterance.rate = rate;
      utterance.pitch = 1.05; // Slightly warmer, friendlier pitch

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = (e) => {
        console.warn('Speech synthesis error:', e);
        setIsSpeaking(false);
      };

      // Slight timeout prevents Chrome cancellation race condition
      setTimeout(() => {
        if (!isMuted && typeof window !== 'undefined' && window.speechSynthesis) {
          window.speechSynthesis.speak(utterance);
        }
      }, 35);
    },
    [isMuted, rate, language, voices, selectVoiceForLanguage]
  );

  const stop = useCallback(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, []);

  const repeat = useCallback(() => {
    if (lastSpokenTextRef.current) {
      speak(lastSpokenTextRef.current);
    }
  }, [speak]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      if (!prev) stop();
      return !prev;
    });
  }, [stop]);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return {
    isSpeaking,
    isMuted,
    rate,
    setRate,
    speak,
    stop,
    repeat,
    toggleMute,
  };
};
