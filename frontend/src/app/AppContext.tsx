import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, getAuthToken, setAuthToken } from "../lib/api";
import { cancelSpeech } from "../lib/speech";
import type { AccountRole, Caregiver, Language, Profile } from "../types/api";

interface AppContextValue {
  account: Caregiver | null;
  activeProfile: Profile | null;
  language: Language;
  voiceRate: number;
  voiceFeedback: boolean;
  loadingAuth: boolean;
  backendOnline: boolean;
  setLanguage: (lang: Language) => void;
  setVoiceRate: (rate: number) => void;
  setVoiceFeedback: (enabled: boolean) => void;
  loginAccount: (input: {
    display_name: string;
    pin: string;
    expected_role: AccountRole;
    stay_signed_in: boolean;
  }) => Promise<void>;
  registerAccount: (input: {
    display_name: string;
    pin: string;
    role: AccountRole;
    stay_signed_in: boolean;
    avatar?: string;
  }) => Promise<void>;
  signOut: () => Promise<void>;
  updateActiveProfilePreferences: (patch: {
    gentle_mode?: boolean;
    preferred_language?: Language;
  }) => Promise<Profile | null>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const STORAGE_LANG_KEY = "mindmitra_language";
const STORAGE_VOICE_KEY = "mindmitra_voice_feedback";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [account, setAccount] = useState<Caregiver | null>(null);
  const [activeProfile, setActiveProfile] = useState<Profile | null>(null);
  const [language, setLanguageState] = useState<Language>(
    () => (localStorage.getItem(STORAGE_LANG_KEY) as Language) || "English"
  );
  const [voiceRate, setVoiceRate] = useState<number>(0.9);
  const [voiceFeedback, setVoiceFeedbackState] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_VOICE_KEY);
    return saved === null ? true : saved === "true";
  });
  const [loadingAuth, setLoadingAuth] = useState<boolean>(true);
  const [backendOnline, setBackendOnline] = useState<boolean>(true);

  const setVoiceFeedback = useCallback((enabled: boolean) => {
    if (!enabled) {
      cancelSpeech();
    }
    setVoiceFeedbackState(enabled);
    localStorage.setItem(STORAGE_VOICE_KEY, String(enabled));
  }, []);

  useEffect(() => {
    if (!voiceFeedback) {
      cancelSpeech();
    }
  }, [voiceFeedback]);

  const setLanguage = useCallback((lang: Language) => {
    cancelSpeech();
    setLanguageState(lang);
    localStorage.setItem(STORAGE_LANG_KEY, lang);
  }, []);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setLoadingAuth(false);
      return;
    }
    api
      .getMe()
      .then((res) => {
        setAccount(res.caregiver);
        setActiveProfile(res.profile);
        setBackendOnline(true);
        if (res.profile?.preferred_language) {
          setLanguage(res.profile.preferred_language);
        }
      })
      .catch(() => {
        setAuthToken(null);
        setAccount(null);
        setActiveProfile(null);
      })
      .finally(() => setLoadingAuth(false));
  }, [setLanguage]);

  const loginAccount = useCallback(
    async (input: {
      display_name: string;
      pin: string;
      expected_role: AccountRole;
      stay_signed_in: boolean;
    }) => {
      const res = await api.login(input);
      setAuthToken(res.access_token, input.stay_signed_in);
      setAccount(res.caregiver);
      setActiveProfile(res.profile);
      setBackendOnline(true);
      if (res.profile?.preferred_language) {
        setLanguage(res.profile.preferred_language);
      }
    },
    [setLanguage]
  );

  const registerAccount = useCallback(
    async (input: {
      display_name: string;
      pin: string;
      role: AccountRole;
      stay_signed_in: boolean;
      avatar?: string;
    }) => {
      const res = await api.register({
        display_name: input.display_name,
        pin: input.pin,
        household_name:
          input.role === "caregiver" ? `${input.display_name}'s Care Circle` : `${input.display_name}'s Space`,
        role: input.role,
        stay_signed_in: input.stay_signed_in,
        avatar: input.avatar || "avatar_1",
      });
      setAuthToken(res.access_token, input.stay_signed_in);
      setAccount(res.caregiver);
      setActiveProfile(res.profile);
      setBackendOnline(true);
    },
    []
  );

  const signOut = useCallback(async () => {
    cancelSpeech();
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setAuthToken(null);
    setAccount(null);
    setActiveProfile(null);
  }, []);

  const updateActiveProfilePreferences = useCallback(
    async (patch: { gentle_mode?: boolean; preferred_language?: Language }) => {
      if (!activeProfile) return null;
      const updated = await api.updateProfile(activeProfile.id, patch);
      setActiveProfile(updated);
      if (patch.preferred_language) {
        setLanguage(patch.preferred_language);
      }
      return updated;
    },
    [activeProfile, setLanguage]
  );

  return (
    <AppContext.Provider
      value={{
        account,
        activeProfile,
        language,
        voiceRate,
        voiceFeedback,
        loadingAuth,
        backendOnline,
        setLanguage,
        setVoiceRate,
        setVoiceFeedback,
        loginAccount,
        registerAccount,
        signOut,
        updateActiveProfilePreferences,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
