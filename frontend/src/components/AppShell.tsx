import React from "react";
import { NavLink } from "react-router-dom";
import {
  BarChart3,
  Gamepad2,
  Home,
  Info,
  LogOut,
  Settings,
  Users,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useApp } from "../app/AppContext";
import { tr } from "../lib/i18n";
import type { Language } from "../types/api";
import { PixelAvatar, PixelWorldBackdrop } from "./PixelArt";
import { SupportMascot } from "./SupportMascot";

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    account,
    activeProfile,
    signOut,
    language,
    setLanguage,
    voiceFeedback,
    setVoiceFeedback,
  } = useApp();

  const playerNav = [
    { to: "/", label: tr(language, "Home"), icon: Home },
    { to: "/play", label: tr(language, "Play Games"), icon: Gamepad2 },
    { to: "/progress", label: tr(language, "My Progress"), icon: BarChart3 },
    { to: "/settings", label: tr(language, "Settings"), icon: Settings },
    { to: "/about", label: tr(language, "About"), icon: Info },
  ];

  const caregiverNav = [
    { to: "/caregiver", label: tr(language, "Caregiver Dashboard"), icon: Users },
    { to: "/about", label: tr(language, "About"), icon: Info },
  ];

  const navItems = account?.role === "caregiver" ? caregiverNav : playerNav;

  return (
    <PixelWorldBackdrop>
      <header className="bg-[#1F1833]/90 backdrop-blur-sm border-b-2 border-[#4B3873] sticky top-0 z-30 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F7C948] text-[#1F1833] border-2 border-[#1F1833] flex items-center justify-center font-pixel text-lg font-bold shrink-0">
              M
            </div>
            <div>
              <span className="font-pixel text-xl text-[#FDE68A] block leading-tight">
                MindMitra
              </span>
              <span className="text-xs text-[#DCE8DD] block">
                {tr(language, "Cognitive Engagement & Memory Support")}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <label className="sr-only" htmlFor="language-select">
              {tr(language, "Language")}
            </label>
            <select
              id="language-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="min-h-[44px] px-3 py-1.5 rounded-xl border-2 border-[#4B3873] bg-[#2B2144] text-white text-base font-medium"
            >
              <option value="English">English</option>
              <option value="ಕನ್ನಡ">ಕನ್ನಡ</option>
              <option value="हिन्दी">हिन्दी</option>
            </select>

            <button
              type="button"
              onClick={() => setVoiceFeedback(!voiceFeedback)}
              aria-pressed={voiceFeedback}
              className="min-h-[44px] min-w-[44px] px-3 py-1.5 rounded-xl border-2 border-[#4B3873] bg-[#2B2144] hover:bg-[#3A2A5E] text-white flex items-center gap-2 text-sm font-medium transition-colors"
            >
              {voiceFeedback ? (
                <Volume2 className="w-5 h-5 text-[#F7C948]" aria-hidden="true" />
              ) : (
                <VolumeX className="w-5 h-5 text-slate-300" aria-hidden="true" />
              )}
              <span className="hidden md:inline">
                {voiceFeedback ? tr(language, "Voice On") : tr(language, "Voice Off")}
              </span>
            </button>

            {account && (
              <div className="flex items-center gap-2 pl-2 border-l border-[#4B3873]">
                {activeProfile && <PixelAvatar id={activeProfile.avatar} size={36} />}
                <span className="font-semibold text-base text-[#FDE68A] hidden sm:inline">
                  {activeProfile?.name || account.display_name}
                </span>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="min-h-[44px] px-3 py-1.5 rounded-xl border-2 border-[#4B3873] bg-[#2B2144] hover:bg-[#3A2A5E] text-white text-sm font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>{tr(language, "Sign Out")}</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {account && (
          <nav
            aria-label="Main navigation"
            className="max-w-6xl mx-auto px-4 sm:px-6 pb-2.5 flex gap-2 overflow-x-auto"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/" || item.to === "/caregiver"}
                  className={({ isActive }) =>
                    `min-h-[44px] px-4 py-2 rounded-xl text-base font-bold flex items-center gap-2 whitespace-nowrap transition-colors ${
                      isActive
                        ? "bg-[#F7C948] text-[#1F1833]"
                        : "text-[#FAF8F2] hover:bg-[#3A2A5E]"
                    }`
                  }
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        )}
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {account ? <div className="pixel-frame p-5 sm:p-8">{children}</div> : children}
      </main>

      <footer className="relative z-10 py-4 px-4 text-center text-sm text-[#DCE8DD]">
        {tr(
          language,
          "MindMitra is an educational cognitive engagement platform. It is not a medical device and does not diagnose or treat medical conditions."
        )}
      </footer>
      <SupportMascot />
    </PixelWorldBackdrop>
  );
}
