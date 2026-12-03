import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserPrefs } from '../types';

const STORAGE_KEY = 'sahi_safar_user_preferences_v1';

const DEFAULT_PREFS: UserPrefs = {
  preference: 'balanced',
  max_budget_inr: 60,
  max_walk_m: 600,
  language: 'Hinglish',
  isWomanCommuter: false,
  hasCompletedOnboarding: false,
};

interface UserPrefsContextType {
  prefs: UserPrefs;
  updatePrefs: (newPrefs: Partial<UserPrefs>) => void;
  clearAllData: () => void;
}

const UserPrefsContext = createContext<UserPrefsContextType | undefined>(undefined);

export const UserPrefsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [prefs, setPrefs] = useState<UserPrefs>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return { ...DEFAULT_PREFS, ...JSON.parse(stored) };
      }
    } catch (e) {
      console.warn('Failed to parse localStorage preferences:', e);
    }
    return DEFAULT_PREFS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch (e) {
      console.warn('Failed to save preferences to localStorage:', e);
    }
  }, [prefs]);

  const updatePrefs = (newPrefs: Partial<UserPrefs>) => {
    setPrefs((prev) => ({ ...prev, ...newPrefs }));
  };

  const clearAllData = () => {
    try {
      localStorage.clear();
      setPrefs({ ...DEFAULT_PREFS, hasCompletedOnboarding: true });
    } catch (e) {
      console.error('Failed to clear localStorage:', e);
    }
  };

  return (
    <UserPrefsContext.Provider value={{ prefs, updatePrefs, clearAllData }}>
      {children}
    </UserPrefsContext.Provider>
  );
};

export const useUserPrefs = () => {
  const context = useContext(UserPrefsContext);
  if (!context) {
    throw new Error('useUserPrefs must be used within a UserPrefsProvider');
  }
  return context;
};
