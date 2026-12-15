import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Eye, EyeOff, HeartHandshake, Loader2, Sparkles } from "lucide-react";
import { useApp } from "../../app/AppContext";
import { PixelAvatar, PixelGameIllustration } from "../../components/PixelArt";
import { ApiError } from "../../lib/api";
import { tr } from "../../lib/i18n";
import type { AccountRole } from "../../types/api";

const PIXEL_AVATARS = ["avatar_1", "avatar_2", "avatar_3", "avatar_4", "avatar_5", "avatar_6"];

export function RoleLanding() {
  const { loginAccount, registerAccount, language } = useApp();
  const reduceMotion = useReducedMotion();

  const [selectedRole, setSelectedRole] = useState<AccountRole | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register">("register");
  const [displayName, setDisplayName] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [staySignedIn, setStaySignedIn] = useState(true);
  const [avatar, setAvatar] = useState("avatar_1");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const openRoleForm = (role: AccountRole, mode: "login" | "register") => {
    setSelectedRole(role);
    setAuthMode(mode);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole || submitting) return;
    setError(null);
    const trimmedName = displayName.trim();
    const cleanedPin = pin.trim();
    if (!trimmedName) {
      setError("Please enter your name.");
      return;
    }
    if (!/^\d{4}$/.test(cleanedPin)) {
      setError("Please enter a 4-digit PIN (numbers only).");
      return;
    }
    setSubmitting(true);
    try {
      if (authMode === "register") {
        await registerAccount({
          display_name: trimmedName,
          pin: cleanedPin,
          role: selectedRole,
          stay_signed_in: staySignedIn,
          avatar,
        });
      } else {
        await loginAccount({
          display_name: trimmedName,
          pin: cleanedPin,
          expected_role: selectedRole,
          stay_signed_in: staySignedIn,
        });
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : "Authentication failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: "easeOut" }}
      className="max-w-4xl mx-auto my-auto py-4"
    >
      <div className="pixel-frame p-6 sm:p-10 space-y-8">
        {/* Welcome Banner */}
        <div className="text-center space-y-3">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35 }}
            className="flex justify-center gap-3 mb-2"
          >
            <PixelGameIllustration game="Sequence Safari" />
            <PixelGameIllustration game="Focus Finder" />
            <PixelGameIllustration game="Word Connections" />
          </motion.div>
          <p className="font-pixel text-xs uppercase tracking-widest text-[#F7C948]">
            16-BIT COGNITIVE WORLD
          </p>
          <h1
            className="font-pixel text-3xl sm:text-5xl text-[#FFFDF7] tracking-tight"
            style={{ textShadow: "0 3px 0 #170F26" }}
          >
            MindMitra
          </h1>
          <p className="text-lg sm:text-xl text-[#E2D4F6] max-w-2xl mx-auto">
            {tr(language, "Your personal world of cognitive games and memory practice.")}
          </p>
        </div>

        {!selectedRole ? (
          /* Two Distinct Role Cards */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <motion.div
              whileHover={reduceMotion ? undefined : { y: -4 }}
              transition={{ duration: 0.18 }}
              className="pixel-card pixel-card-interactive p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#F7C948]/20 text-[#FDE68A] border border-[#F7C948]/40">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  {tr(language, "Player World")}
                </span>
                <h2 className="font-pixel text-xl text-[#FFFDF7]">
                  {tr(language, "I'm here to play")}
                </h2>
                <p className="text-base text-[#D8C7F2]">
                  {tr(
                    language,
                    "Enjoy memory games, discover new challenges, and build your own practice journey."
                  )}
                </p>
              </div>
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => openRoleForm("player", "register")}
                  className="pixel-btn-gold min-h-[48px] w-full px-5 py-2.5 text-base"
                >
                  {tr(language, "Create a player account")}
                </button>
                <button
                  type="button"
                  onClick={() => openRoleForm("player", "login")}
                  className="pixel-btn-sky min-h-[48px] w-full px-5 py-2.5 text-base"
                >
                  {tr(language, "Sign in as a player")}
                </button>
              </div>
            </motion.div>

            <motion.div
              whileHover={reduceMotion ? undefined : { y: -4 }}
              transition={{ duration: 0.18 }}
              className="pixel-card pixel-card-interactive p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#2E7D6B]/30 text-[#A7F3D0] border border-[#2E7D6B]/60">
                  <HeartHandshake className="w-3.5 h-3.5" aria-hidden="true" />
                  {tr(language, "Caregiver Portal")}
                </span>
                <h2 className="font-pixel text-xl text-[#FFFDF7]">
                  {tr(language, "I'm a caregiver")}
                </h2>
                <p className="text-base text-[#D8C7F2]">
                  {tr(
                    language,
                    "Connect with the people you support and follow their cognitive-game activity and progress."
                  )}
                </p>
              </div>
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => openRoleForm("caregiver", "register")}
                  className="pixel-btn-forest min-h-[48px] w-full px-5 py-2.5 text-base"
                >
                  {tr(language, "Create a caregiver account")}
                </button>
                <button
                  type="button"
                  onClick={() => openRoleForm("caregiver", "login")}
                  className="min-h-[48px] w-full px-5 py-2.5 rounded-full border-2 border-[#7E63A8] bg-[#231636] hover:border-[#F7C948] hover:bg-[#2F1E47] font-bold text-base text-[#FFFDF7] transition-colors"
                >
                  {tr(language, "Sign in as a caregiver")}
                </button>
              </div>
            </motion.div>
          </div>
        ) : (
          /* Role-Aware Auth Form */
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-lg mx-auto pixel-card p-6 sm:p-8 space-y-5"
          >
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedRole(null);
                  setError(null);
                }}
                className="min-h-[44px] px-3 py-1.5 rounded-xl border border-[#63498C] bg-[#231636] hover:border-[#F7C948] font-semibold text-sm text-[#FFFDF7] flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                {tr(language, "Back")}
              </button>
              <span className="font-pixel text-xs uppercase px-3 py-1 rounded-full bg-[#F7C948]/20 text-[#FDE68A] border border-[#F7C948]/40">
                {selectedRole === "player" ? "Player" : "Caregiver"}
              </span>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("register");
                  setError(null);
                }}
                className={`min-h-[44px] flex-1 rounded-xl font-bold border-2 transition-colors ${
                  authMode === "register"
                    ? "bg-[#F7C948] text-[#1F1833] border-[#1F1833]"
                    : "bg-[#231636] text-[#E2D4F6] border-[#63498C]"
                }`}
              >
                {tr(language, "Create Account")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("login");
                  setError(null);
                }}
                className={`min-h-[44px] flex-1 rounded-xl font-bold border-2 transition-colors ${
                  authMode === "login"
                    ? "bg-[#F7C948] text-[#1F1833] border-[#1F1833]"
                    : "bg-[#231636] text-[#E2D4F6] border-[#63498C]"
                }`}
              >
                {tr(language, "Sign In")}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="auth-display-name" className="block font-semibold mb-1.5 text-[#FDE68A]">
                  {tr(language, "Your Name")}
                </label>
                <input
                  id="auth-display-name"
                  type="text"
                  maxLength={40}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={selectedRole === "player" ? "e.g. Asha" : "e.g. Priya"}
                  className="pixel-input min-h-[48px] w-full px-4 py-2 text-lg"
                  required
                />
              </div>

              {authMode === "register" && selectedRole === "player" && (
                <div>
                  <span className="block font-semibold mb-2 text-[#FDE68A]">{tr(language, "Choose Your Pixel Avatar")}</span>
                  <div className="flex flex-wrap gap-2">
                    {PIXEL_AVATARS.map((av) => (
                      <button
                        key={av}
                        type="button"
                        onClick={() => setAvatar(av)}
                        aria-label={`Select ${av}`}
                        aria-pressed={avatar === av}
                        className={`p-1 rounded-xl border-2 transition-all ${
                          avatar === av
                            ? "border-[#F7C948] bg-[#F7C948]/20 scale-105"
                            : "border-[#63498C] bg-[#231636]"
                        }`}
                      >
                        <PixelAvatar id={av} size={44} />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-pin" className="block font-semibold mb-1.5 text-[#FDE68A]">
                  {tr(language, "4-Digit PIN")}
                </label>
                <div className="relative">
                  <input
                    id="auth-pin"
                    type={showPin ? "text" : "password"}
                    inputMode="numeric"
                    maxLength={4}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    placeholder="4 digits (e.g. 1234)"
                    className="pixel-input min-h-[48px] w-full px-4 py-2 pr-24 text-lg tracking-widest"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin(!showPin)}
                    className="min-h-[40px] px-3 rounded-lg text-sm font-bold text-[#FDE68A] hover:bg-[#3A2859] absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1"
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    <span>{showPin ? tr(language, "Hide") : tr(language, "Show")}</span>
                  </button>
                </div>
              </div>

              <label className="min-h-[44px] flex items-center gap-3 cursor-pointer text-[#E2D4F6]">
                <input
                  type="checkbox"
                  checked={staySignedIn}
                  onChange={(e) => setStaySignedIn(e.target.checked)}
                  className="w-5 h-5 accent-[#F7C948]"
                />
                <span className="text-base font-medium">{tr(language, "Stay signed in on this device")}</span>
              </label>

              {error && (
                <p role="alert" className="text-[#FECACA] font-semibold bg-red-950/70 border border-red-400/50 rounded-xl px-4 py-2.5">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="pixel-btn-gold min-h-[52px] w-full px-6 py-3 text-lg flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />}
                <span>
                  {submitting
                    ? "Please wait..."
                    : authMode === "register"
                    ? `Create ${selectedRole === "player" ? "Player" : "Caregiver"} Account`
                    : `Sign In as ${selectedRole === "player" ? "Player" : "Caregiver"}`}
                </span>
              </button>
            </form>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
