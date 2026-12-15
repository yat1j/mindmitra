import { useCallback, useEffect, useState } from "react";
import { KeyRound, ShieldOff } from "lucide-react";
import { useApp } from "../app/AppContext";
import { api } from "../lib/api";
import { tr } from "../lib/i18n";
import type { Language, LinkedCaregiver, PairingCode } from "../types/api";

export function SettingsPage() {
  const {
    activeProfile,
    language,
    updateActiveProfilePreferences,
    voiceRate,
    setVoiceRate,
    voiceFeedback,
    setVoiceFeedback,
  } = useApp();

  const [gentleMode, setGentleMode] = useState<boolean>(activeProfile?.gentle_mode ?? false);
  const [prefLang, setPrefLang] = useState<Language>(activeProfile?.preferred_language ?? "English");
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  const [pairingCode, setPairingCode] = useState<PairingCode | null>(null);
  const [linkedCaregivers, setLinkedCaregivers] = useState<LinkedCaregiver[]>([]);
  const [generatingCode, setGeneratingCode] = useState(false);

  const loadCaregivers = useCallback(async () => {
    if (!activeProfile) return;
    try {
      const list = await api.listPlayerCaregivers(activeProfile.id);
      setLinkedCaregivers(list);
    } catch {
      // ignore
    }
  }, [activeProfile]);

  useEffect(() => {
    void loadCaregivers();
  }, [loadCaregivers]);

  if (!activeProfile) return null;

  const handleSave = async () => {
    setSaveMsg(null);
    await updateActiveProfilePreferences({
      gentle_mode: gentleMode,
      preferred_language: prefLang,
    });
    setSaveMsg("Settings saved.");
  };

  const handleGenerateCode = async () => {
    setGeneratingCode(true);
    try {
      const code = await api.generatePairingCode(activeProfile.id);
      setPairingCode(code);
    } finally {
      setGeneratingCode(false);
    }
  };

  const handleRevoke = async (caregiverId: string) => {
    await api.revokeCaregiver(activeProfile.id, caregiverId);
    await loadCaregivers();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <section className="pixel-card rounded-2xl p-6 sm:p-8 space-y-5">
        <div>
          <h1 className="font-pixel text-2xl text-[#FDE68A]">
            {tr(language, "Player & Accessibility Settings")}
          </h1>
          <p className="text-lg text-[#D8C7F2] mt-2">
            {activeProfile.name}
          </p>
        </div>

        <div>
          <label htmlFor="settings-lang" className="block font-bold text-[#FFFDF7] mb-1.5">
            {tr(language, "Preferred Language")}
          </label>
          <select
            id="settings-lang"
            value={prefLang}
            onChange={(e) => setPrefLang(e.target.value as Language)}
            className="pixel-input min-h-[48px] w-full max-w-sm px-4 py-2"
          >
            <option value="English">English</option>
            <option value="ಕನ್ನಡ">ಕನ್ನಡ</option>
            <option value="हिन्दी">हिन्दी</option>
          </select>
        </div>

        <label className="min-h-[48px] flex items-center gap-3 p-3.5 rounded-xl bg-[#211433] border-2 border-[#63498C] hover:border-[#F7C948]/70 cursor-pointer transition-colors">
          <input
            type="checkbox"
            checked={gentleMode}
            onChange={(e) => setGentleMode(e.target.checked)}
            className="w-5 h-5 accent-[#F7C948]"
          />
          <span>
            <span className="font-bold text-[#FFFDF7] block">{tr(language, "Gentle Mode")}</span>
            <span className="text-sm text-[#D8C7F2] block">
              {tr(language, "Keeps adaptive difficulty capped at Balanced (level 3 of 5).")}
            </span>
          </span>
        </label>

        <label className="min-h-[48px] flex items-center gap-3 p-3.5 rounded-xl bg-[#211433] border-2 border-[#63498C] hover:border-[#F7C948]/70 cursor-pointer transition-colors">
          <input
            type="checkbox"
            checked={voiceFeedback}
            onChange={(e) => setVoiceFeedback(e.target.checked)}
            className="w-5 h-5 accent-[#F7C948]"
          />
          <span>
            <span className="font-bold text-[#FFFDF7] block">{tr(language, "Read Answer Feedback Aloud")}</span>
            <span className="text-sm text-[#D8C7F2] block">
              {tr(language, "Automatically speaks explanations after you submit an answer.")}
            </span>
          </span>
        </label>

        <div>
          <label htmlFor="voice-rate" className="block font-bold text-[#FFFDF7] mb-1.5">
            {tr(language, "Voice Speaking Speed")}: {voiceRate.toFixed(2)}x
          </label>
          <input
            id="voice-rate"
            type="range"
            min={0.65}
            max={1.25}
            step={0.05}
            value={voiceRate}
            onChange={(e) => setVoiceRate(Number(e.target.value))}
            className="w-full max-w-sm accent-[#F7C948]"
          />
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => void handleSave()}
            className="pixel-btn-forest min-h-[48px] px-6 py-2.5"
          >
            {tr(language, "Save Settings")}
          </button>
          {saveMsg && <span className="text-[#6EE7B7] font-semibold">{tr(language, "Settings saved.")}</span>}
        </div>
      </section>

      {/* Caregiver Access -> Link a Caregiver */}
      <section className="pixel-card rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="w-6 h-6 text-[#FDE68A]" aria-hidden="true" />
          <h2 className="font-pixel text-xl text-[#FDE68A]">{tr(language, "Caregiver Access")}</h2>
        </div>
        <p className="text-base text-[#D8C7F2]">
          {tr(language, "Generate a one-time 6-digit pairing code to share with a trusted caregiver. They can view your progress summaries without changing your account.")}
        </p>

        <button
          type="button"
          disabled={generatingCode}
          onClick={() => void handleGenerateCode()}
          className="pixel-btn-gold min-h-[48px] px-6 py-2.5 text-base"
        >
          {generatingCode ? "..." : tr(language, "Link a caregiver (Generate 6-digit code)")}
        </button>

        {pairingCode && (
          <div className="p-5 rounded-2xl bg-[#211433] border-2 border-[#F7C948] space-y-2">
            <p className="text-sm font-semibold text-[#FDE68A]">
              {tr(language, "Share this code with a caregiver you trust to connect your accounts.")}
            </p>
            <p className="font-pixel text-3xl tracking-[0.25em] text-[#FFFDF7]">
              {pairingCode.code}
            </p>
            <p className="text-xs text-[#D8C7F2]">{tr(language, "Single-use · expires in 15 minutes")}</p>
          </div>
        )}

        {linkedCaregivers.length > 0 && (
          <div className="pt-3 border-t border-[#63498C] space-y-2">
            <h3 className="font-bold text-[#FDE68A]">{tr(language, "Connected Caregivers")}</h3>
            {linkedCaregivers.map((cg) => (
              <div
                key={cg.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#211433] border border-[#63498C]"
              >
                <div>
                  <p className="font-bold text-[#FFFDF7]">{cg.display_name}</p>
                  <p className="text-sm text-[#D8C7F2]">
                    {cg.email.endsWith("@mindmitra.local") ? "Caregiver account" : cg.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRevoke(cg.id)}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl border border-red-400/50 text-[#FCA5A5] hover:bg-red-950/60 font-semibold text-sm flex items-center gap-1.5 transition-colors"
                >
                  <ShieldOff className="w-4 h-4" aria-hidden="true" />
                  <span>{tr(language, "Revoke access")}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
