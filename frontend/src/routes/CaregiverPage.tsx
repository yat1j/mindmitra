import React, { useCallback, useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CalendarPlus, Download, Link2, ShieldCheck, Trash2, Unlink } from "lucide-react";
import { useApp } from "../app/AppContext";
import { PixelAvatar } from "../components/PixelArt";
import { api, ApiError } from "../lib/api";
import { tr } from "../lib/i18n";
import type { LinkedPlayer } from "../types/api";

const GAME_OPTIONS = [
  "Sequence Safari",
  "Focus Finder",
  "Number Navigator",
  "Word Connections",
  "Daily Life Planner",
  "Adaptive Mix",
];

export function CaregiverPage() {
  const { account, language } = useApp();
  const reduceMotion = useReducedMotion();
  const [linkedPlayers, setLinkedPlayers] = useState<LinkedPlayer[]>([]);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const [pairCode, setPairCode] = useState("");
  const [pairError, setPairError] = useState<string | null>(null);
  const [pairMsg, setPairMsg] = useState<string | null>(null);
  const [pairing, setPairing] = useState(false);

  const [assignGame, setAssignGame] = useState("Sequence Safari");
  const [assignFreq, setAssignFreq] = useState<"daily" | "weekly">("daily");
  const [assignCount, setAssignCount] = useState(1);
  const [assignNote, setAssignNote] = useState("");
  const [assignMsg, setAssignMsg] = useState<string | null>(null);

  const loadLinkedPlayers = useCallback(async () => {
    setLoading(true);
    try {
      const list = (await api.getLinkedPlayers()) || [];
      setLinkedPlayers(list);
      setSelectedPlayerId((prev) =>
        list.length > 0 && !list.some((p) => p.profile.id === prev) ? list[0].profile.id : prev
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLinkedPlayers();
  }, [loadLinkedPlayers]);

  const handlePair = async (e: React.FormEvent) => {
    e.preventDefault();
    setPairError(null);
    setPairMsg(null);
    if (!/^\d{6}$/.test(pairCode.trim())) {
      setPairError("Please enter the 6-digit pairing code from the player's Settings page.");
      return;
    }
    setPairing(true);
    try {
      const linked = await api.pairWithCode(pairCode.trim());
      setPairCode("");
      setPairMsg(`Connected to ${linked.name}.`);
      await loadLinkedPlayers();
      setSelectedPlayerId(linked.id);
    } catch (err) {
      setPairError(err instanceof ApiError ? err.message : "Could not link player.");
    } finally {
      setPairing(false);
    }
  };

  const handleUnlink = async (profileId: string) => {
    await api.unlinkPlayer(profileId);
    await loadLinkedPlayers();
  };

  const handleAssignActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    setAssignMsg(null);
    if (!selectedPlayerId) return;
    await api.createAssignment({
      profile_id: selectedPlayerId,
      game: assignGame,
      frequency: assignFreq,
      target_count: assignCount,
      note: assignNote,
    });
    setAssignNote("");
    setAssignMsg("Activity assigned.");
    await loadLinkedPlayers();
  };

  const activePlayer = linkedPlayers.find((lp) => lp.profile.id === selectedPlayerId) || null;
  const revealProps = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 12 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.15 },
        transition: { duration: 0.25, ease: "easeOut" },
      };

  return (
    <div className="space-y-8">
      <motion.section {...revealProps} className="pixel-card rounded-2xl p-6 sm:p-8 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-pixel text-xs uppercase tracking-widest text-[#FDE68A] mb-1">
              Caregiver Portal · {linkedPlayers.length} Linked{" "}
              {linkedPlayers.length === 1 ? "Player" : "Players"}
            </p>
            <h1 className="font-pixel text-2xl sm:text-3xl text-[#FFFDF7]">
              Welcome, {account?.display_name || "Caregiver"}
            </h1>
          </div>
          {linkedPlayers.length > 0 && (
            <button
              type="button"
              onClick={() => void api.exportCaregiverCsv()}
              className="min-h-[44px] px-4 py-2 rounded-xl border-2 border-[#63498C] bg-[#211433] hover:bg-[#3A2759] hover:border-[#F7C948] text-[#FFFDF7] font-semibold flex items-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>{tr(language, "Download caregiver report (CSV)")}</span>
            </button>
          )}
        </div>
        <p className="text-sm text-[#6EE7B7] flex items-center gap-2 pt-1 font-medium">
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            Read-only access to explicitly linked players only. These summaries reflect game practice and are not clinical assessments.
          </span>
        </p>
      </motion.section>

      {/* Link a Player with 6-digit Pairing Code */}
      <motion.section {...revealProps} className="pixel-card rounded-2xl p-6 space-y-4">
        <h2 className="font-pixel text-lg text-[#FDE68A] flex items-center gap-2">
          <Link2 className="w-5 h-5 text-[#FDE68A]" aria-hidden="true" />
          {linkedPlayers.length > 0 ? "Link Another Player" : "Link a Player"}
        </h2>
        <p className="text-base text-[#D8C7F2]">
          Ask the player to open <strong className="text-[#FFFDF7]">Settings → Caregiver Access → Link a caregiver</strong> and share their 6-digit code.
        </p>
        <form onSubmit={handlePair} className="flex flex-wrap items-end gap-3">
          <div className="w-full sm:w-64">
            <label htmlFor="pair-code-input" className="block font-semibold text-[#FFFDF7] mb-1">
              6-Digit Pairing Code
            </label>
            <input
              id="pair-code-input"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pairCode}
              onChange={(e) => setPairCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="e.g. 482910"
              className="pixel-input min-h-[48px] w-full px-4 py-2 font-pixel text-xl tracking-widest"
              required
            />
          </div>
          <button
            type="submit"
            disabled={pairing}
            className="pixel-btn-gold min-h-[48px] px-6 py-2.5 text-base"
          >
            {pairing ? "Linking..." : "Link Player"}
          </button>
        </form>
        {pairError && <p role="alert" className="text-[#FCA5A5] font-semibold">{pairError}</p>}
        {pairMsg && <p className="text-[#6EE7B7] font-semibold">{pairMsg}</p>}
      </motion.section>

      {loading ? (
        <p className="text-[#D8C7F2]">Loading linked players...</p>
      ) : linkedPlayers.length === 0 ? (
        <motion.section {...revealProps} className="pixel-card rounded-2xl p-8 text-center space-y-2">
          <h2 className="font-pixel text-xl text-[#FDE68A]">No Linked Players Yet</h2>
          <p className="text-base text-[#D8C7F2] max-w-xl mx-auto">
            Once a player shares their 6-digit pairing code above, their progress summary, session history, and skill trends will appear here.
          </p>
        </motion.section>
      ) : (
        <>
          {/* Player Selector */}
          <section aria-label="Select linked player" className="flex flex-wrap gap-3">
            {linkedPlayers.map((lp) => {
              const isSelected = lp.profile.id === selectedPlayerId;
              return (
                <button
                  key={lp.profile.id}
                  type="button"
                  onClick={() => setSelectedPlayerId(lp.profile.id)}
                  aria-pressed={isSelected}
                  className={`min-h-[52px] px-4 py-2 rounded-2xl border-2 flex items-center gap-3 font-bold transition-all ${
                    isSelected
                      ? "border-[#1F1833] bg-[#F7C948] text-[#1F1833] shadow-sm"
                      : "border-[#63498C] bg-[#211433] hover:bg-[#3A2759] hover:border-[#F7C948] text-[#FFFDF7]"
                  }`}
                >
                  <PixelAvatar id={lp.profile.avatar} size={32} />
                  <span>{lp.profile.name}</span>
                </button>
              );
            })}
          </section>

          {activePlayer && (
            <div className="space-y-6">
              <motion.section {...revealProps} className="pixel-card rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#63498C] pb-4">
                  <div className="flex items-center gap-3">
                    <PixelAvatar id={activePlayer.profile.avatar} size={48} />
                    <div>
                      <h2 className="font-pixel text-xl text-[#FDE68A]">
                        {activePlayer.profile.name}
                      </h2>
                      <p className="text-sm text-[#D8C7F2]">
                        Viewing authorised progress for {activePlayer.profile.name}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleUnlink(activePlayer.profile.id)}
                    className="min-h-[42px] px-3.5 py-2 rounded-xl border border-red-400/50 text-[#FCA5A5] hover:bg-red-950/60 font-semibold text-sm flex items-center gap-1.5 transition-colors"
                  >
                    <Unlink className="w-4 h-4" aria-hidden="true" />
                    <span>Unlink Player</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-[#211433] border-2 border-[#63498C] rounded-2xl p-4">
                    <p className="text-sm font-semibold text-[#D8C7F2]">Sessions completed</p>
                    <p className="font-pixel text-2xl sm:text-3xl text-[#FFFDF7] mt-2">
                      {activePlayer.sessions_completed}
                    </p>
                  </div>
                  <div className="bg-[#211433] border-2 border-[#63498C] rounded-2xl p-4">
                    <p className="text-sm font-semibold text-[#D8C7F2]">Average score</p>
                    <p className="font-pixel text-2xl sm:text-3xl text-[#FDE68A] mt-2">
                      {activePlayer.average_score}%
                    </p>
                  </div>
                  <div className="bg-[#211433] border-2 border-[#63498C] rounded-2xl p-4">
                    <p className="text-sm font-semibold text-[#D8C7F2]">Practice time</p>
                    <p className="font-pixel text-2xl sm:text-3xl text-[#FFFDF7] mt-2">
                      {activePlayer.practice_minutes} min
                    </p>
                  </div>
                </div>

                {activePlayer.recent_sessions.length > 0 ? (
                  <div className="overflow-x-auto">
                    <h3 className="font-bold text-lg text-[#FDE68A] mb-2">Recent Sessions</h3>
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#63498C] text-sm text-[#D8C7F2]">
                          <th className="py-2 pr-4">Date</th>
                          <th className="py-2 pr-4">Activity</th>
                          <th className="py-2 pr-4">Difficulty</th>
                          <th className="py-2 pr-4">Score</th>
                          <th className="py-2">Duration</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#63498C]/60">
                        {activePlayer.recent_sessions.map((s) => (
                          <tr key={s.id}>
                            <td className="py-2.5 pr-4 text-sm text-[#D8C7F2]">{s.date}</td>
                            <td className="py-2.5 pr-4 font-semibold text-[#FFFDF7]">{s.game}</td>
                            <td className="py-2.5 pr-4 text-[#D8C7F2]">{s.difficulty}</td>
                            <td className="py-2.5 pr-4 font-bold text-[#FDE68A]">
                              {s.score}% ({s.correct}/{s.total})
                            </td>
                            <td className="py-2.5 text-[#FFFDF7]">{s.duration}s</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-base text-[#D8C7F2]">
                    {activePlayer.profile.name} hasn&apos;t completed any sessions yet.
                  </p>
                )}
              </motion.section>

              {/* Assign Daily / Weekly Activities */}
              <motion.section {...revealProps} className="pixel-card rounded-2xl p-6 space-y-4">
                <h3 className="font-pixel text-lg text-[#FDE68A] flex items-center gap-2">
                  <CalendarPlus className="w-5 h-5 text-[#FDE68A]" aria-hidden="true" />
                  Suggest Activity for {activePlayer.profile.name}
                </h3>
                <form onSubmit={handleAssignActivity} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                  <div>
                    <label htmlFor="assign-game" className="block font-semibold text-[#FFFDF7] mb-1">
                      Activity
                    </label>
                    <select
                      id="assign-game"
                      value={assignGame}
                      onChange={(e) => setAssignGame(e.target.value)}
                      className="pixel-input min-h-[44px] w-full px-3 py-2"
                    >
                      {GAME_OPTIONS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="assign-freq" className="block font-semibold text-[#FFFDF7] mb-1">
                      Schedule
                    </label>
                    <select
                      id="assign-freq"
                      value={assignFreq}
                      onChange={(e) => setAssignFreq(e.target.value as "daily" | "weekly")}
                      className="pixel-input min-h-[44px] w-full px-3 py-2"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="assign-count" className="block font-semibold text-[#FFFDF7] mb-1">
                      Rounds
                    </label>
                    <input
                      id="assign-count"
                      type="number"
                      min={1}
                      max={14}
                      value={assignCount}
                      onChange={(e) => setAssignCount(Number(e.target.value))}
                      className="pixel-input min-h-[44px] w-full px-3 py-2"
                    />
                  </div>
                  <button type="submit" className="pixel-btn-forest min-h-[44px] px-4 py-2">
                    Assign
                  </button>
                </form>
                <input
                  type="text"
                  maxLength={240}
                  value={assignNote}
                  onChange={(e) => setAssignNote(e.target.value)}
                  placeholder="Optional supportive note (e.g. Try one round after morning tea)"
                  className="pixel-input min-h-[44px] w-full px-3.5 py-2"
                />
                {assignMsg && <p className="text-[#6EE7B7] font-semibold">{assignMsg}</p>}

                {activePlayer.assignments.length > 0 && (
                  <div className="space-y-2 pt-2">
                    {activePlayer.assignments.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#211433] border border-[#63498C]"
                      >
                        <div>
                          <p className="font-semibold text-[#FFFDF7]">
                            {a.game} ({a.frequency} × {a.target_count})
                          </p>
                          {a.note && <p className="text-xs text-[#D8C7F2]">{a.note}</p>}
                        </div>
                        <button
                          type="button"
                          onClick={() => void api.deleteAssignment(a.id).then(loadLinkedPlayers)}
                          aria-label={`Remove ${a.game}`}
                          className="min-h-[36px] min-w-[36px] p-1.5 rounded-lg text-[#FCA5A5] hover:bg-red-950/60"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </motion.section>
            </div>
          )}
        </>
      )}
    </div>
  );
}
