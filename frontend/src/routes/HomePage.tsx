import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CheckCircle2, Clock, Sparkles } from "lucide-react";
import { useApp } from "../app/AppContext";
import { PixelGameIllustration } from "../components/PixelArt";
import { api } from "../lib/api";
import { tr } from "../lib/i18n";
import { buildLocalProgress } from "../lib/localStore";
import type { AdaptiveRecommendation, AssignedActivity, GameInfo, ProgressData } from "../types/api";

const FALLBACK_GAMES: GameInfo[] = [
  { id: "sequence-safari", name: "Sequence Safari", icon: "🧠", domain: "Memory", skill: "short_term_memory", description: "Remember the order of numbers, letters and everyday items.", question_count: 15, supports_study_recall: true },
  { id: "focus-finder", name: "Focus Finder", icon: "🔎", domain: "Attention", skill: "visual_attention", description: "Notice details, scan carefully and find the target.", question_count: 14, supports_study_recall: false },
  { id: "number-navigator", name: "Number Navigator", icon: "🔢", domain: "Reasoning", skill: "numerical_reasoning", description: "Discover number patterns and solve gentle logic challenges.", question_count: 14, supports_study_recall: false },
  { id: "word-connections", name: "Word Connections", icon: "🔤", domain: "Language", skill: "verbal_fluency", description: "Build word associations, identify meanings and spot categories.", question_count: 15, supports_study_recall: false },
  { id: "daily-life-planner", name: "Daily Life Planner", icon: "🧭", domain: "Planning", skill: "everyday_planning", description: "Use everyday reasoning to organise steps and make practical choices.", question_count: 14, supports_study_recall: false },
];

export function HomePage() {
  const { activeProfile, language } = useApp();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const [games, setGames] = useState<GameInfo[]>([]);
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [recommendation, setRecommendation] = useState<AdaptiveRecommendation | null>(null);
  const [assignments, setAssignments] = useState<AssignedActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error] = useState<string | null>(null);

  useEffect(() => {
    if (!activeProfile) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([
      api.listGames(),
      api.getProgress(activeProfile.id),
      api.getRecommendations(activeProfile.id),
      api.getProfileAssignments(activeProfile.id).catch(() => []),
    ])
      .then(([g, p, r, a]) => {
        if (cancelled) return;
        setGames(g);
        setProgress(p);
        setRecommendation(r);
        setAssignments(a);
      })
      .catch(async () => {
        if (cancelled) return;
        setGames(FALLBACK_GAMES);
        const localProg = await buildLocalProgress(activeProfile);
        setProgress(localProg);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeProfile]);

  if (!activeProfile) return null;

  const scrollReveal = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.22, delay, ease: "easeOut" },
        };

  return (
    <div className="space-y-8">
      {/* Warm Welcome + Daily Practice */}
      <motion.section
        {...scrollReveal(0)}
        className="pixel-card p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6"
      >
        <div className="space-y-2 max-w-2xl">
          <h1 className="font-pixel text-2xl sm:text-3xl text-[#FDE68A]">
            {tr(language, "Welcome")}, {activeProfile.name}!
          </h1>
          <p className="text-lg text-[#E2D4F6]">
            {tr(
              language,
              "Take your time and enjoy today's gentle cognitive activities at your own pace."
            )}
          </p>
        </div>

        {progress && (
          <div className="bg-[#211433] border-2 border-[#63498C] rounded-2xl px-5 py-4 min-w-[235px]">
            <p className="text-sm font-semibold text-[#D8C7F2]">{tr(language, "Today's practice")}</p>
            <p className="text-2xl font-bold text-[#FDE68A] mt-0.5">
              {progress.today_activities} / {progress.daily_goal} {tr(language, "activities")}
            </p>
            <div className="w-full h-2.5 bg-[#3A2859] rounded-full mt-2 overflow-hidden">
              <motion.div
                className="h-full bg-[#F7C948] rounded-full"
                initial={reduceMotion ? false : { width: 0 }}
                animate={{
                  width: `${Math.min(100, (progress.today_activities / Math.max(progress.daily_goal, 1)) * 100)}%`,
                }}
                transition={{ duration: 0.45, ease: "easeOut" }}
              />
            </div>
          </div>
        )}
      </motion.section>

      {error && (
        <div role="alert" className="pixel-card p-5 text-[#FECACA]">
          {error}
        </div>
      )}

      {/* Assigned by Caregiver */}
      {assignments.length > 0 && (
        <motion.section
          {...scrollReveal(0.05)}
          aria-labelledby="assigned-heading"
          className="pixel-card p-6 space-y-3 border-[#F7C948]/50"
        >
          <h2 id="assigned-heading" className="font-pixel text-lg text-[#FDE68A]">
            Assigned by Your Caregiver
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {assignments.map((a) => (
              <div
                key={a.id}
                className="p-4 rounded-xl bg-[#211433] border border-[#63498C] flex items-center justify-between gap-3"
              >
                <div>
                  <p className="font-bold text-[#FFFDF7]">
                    {tr(language, a.game)} · {a.frequency} ({a.target_count}x)
                  </p>
                  {a.note && <p className="text-sm text-[#D8C7F2]">{a.note}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/play", { state: { game: a.game, difficulty: "Adaptive" } })}
                  className="pixel-btn-gold min-h-[44px] px-4 py-2 text-sm shrink-0"
                >
                  {tr(language, "Play")}
                </button>
              </div>
            ))}
          </div>
        </motion.section>
      )}

      {/* Personalised Recommendation */}
      {recommendation && (
        <motion.section
          {...scrollReveal(0.08)}
          aria-labelledby="recommended-heading"
          className="rounded-2xl bg-[#2E7D6B]/30 border-2 border-[#4ADE80]/40 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
        >
          <div className="space-y-1.5 min-w-0">
            <div className="inline-flex flex-wrap items-center gap-2 text-sm font-bold text-[#A7F3D0]">
              <Sparkles className="w-4 h-4 text-[#F7C948] shrink-0" aria-hidden="true" />
              <span>{tr(language, "Suggested for you today")} · {tr(language, recommendation.skill_focus)}</span>
            </div>
            <h2 id="recommended-heading" className="font-pixel text-xl text-[#FFFDF7]">
              {tr(language, recommendation.recommended_game)} ({tr(language, recommendation.difficulty_label)})
            </h2>
            <p className="text-base text-[#E2D4F6]">{tr(language, recommendation.message)}</p>
          </div>
          <button
            type="button"
            onClick={() =>
              navigate("/play", {
                state: {
                  game: recommendation.recommended_game,
                  difficulty: "Adaptive",
                },
              })
            }
            className="pixel-btn-gold min-h-[48px] px-5 py-3 text-base flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
          >
            <span>{tr(language, "Start activity")}</span>
            <ArrowRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </motion.section>
      )}

      {/* Summary or First-Run Empty State */}
      {!loading && progress && (
        progress.sessions_completed === 0 ? (
          <motion.section {...scrollReveal(0.1)} className="pixel-card p-6">
            <h2 className="font-pixel text-lg text-[#FDE68A] mb-1">
              {tr(language, "Ready for your first session")}
            </h2>
            <p className="text-base text-[#D8C7F2]">
              {tr(
                language,
                "Your progress summary will appear here after you complete your first activity. Choose any game below to begin."
              )}
            </p>
          </motion.section>
        ) : (
          <motion.section {...scrollReveal(0.1)} aria-label="Your summary" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="pixel-card p-5">
              <p className="text-sm font-semibold text-[#D8C7F2]">{tr(language, "Games played")}</p>
              <p className="text-3xl font-bold text-[#FDE68A] mt-1">{progress.sessions_completed}</p>
            </div>
            <div className="pixel-card p-5">
              <p className="text-sm font-semibold text-[#D8C7F2]">{tr(language, "Average score")}</p>
              <p className="text-3xl font-bold text-[#FDE68A] mt-1">{progress.average_score}%</p>
            </div>
            <div className="pixel-card p-5">
              <p className="text-sm font-semibold text-[#D8C7F2]">{tr(language, "Best score")}</p>
              <p className="text-3xl font-bold text-[#FDE68A] mt-1">{progress.best_score}%</p>
            </div>
            <div className="pixel-card p-5">
              <p className="text-sm font-semibold text-[#D8C7F2]">{tr(language, "Game types")}</p>
              <p className="text-3xl font-bold text-[#FDE68A] mt-1">{progress.game_types_played}</p>
            </div>
          </motion.section>
        )
      )}

      {/* Five Cognitive Activities */}
      <section aria-labelledby="activities-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="activities-heading" className="font-pixel text-xl text-[#FDE68A]">
            {tr(language, "Cognitive Activities")}
          </h2>
          <button
            type="button"
            onClick={() => navigate("/play", { state: { game: "Adaptive Mix", difficulty: "Adaptive" } })}
            className="min-h-[44px] px-4 py-2 rounded-xl border-2 border-[#63498C] bg-[#211433] hover:border-[#F7C948] text-[#FFFDF7] font-semibold text-base transition-colors"
          >
            {tr(language, "Try an Adaptive Mix Round")} →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {games.map((g) => {
            const isRecommended = recommendation?.recommended_game === g.name;
            return (
              <article
                key={g.id}
                className="pixel-card pixel-card-interactive p-6 flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <PixelGameIllustration game={g.name} />
                    <div className="flex items-center gap-2">
                      {isRecommended && (
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#F7C948] text-[#1F1833]">
                          {tr(language, "Recommended")}
                        </span>
                      )}
                      <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#211433] text-[#E2D4F6] border border-[#63498C]">
                        {tr(language, g.domain === "Language" ? "Language_Domain" : g.domain)}
                      </span>
                    </div>
                  </div>
                  <h3 className="font-pixel text-lg text-[#FFFDF7] mb-1.5">{tr(language, g.name)}</h3>
                  <p className="text-base text-[#D8C7F2]">{tr(language, g.description)}</p>
                </div>

                <button
                  type="button"
                  onClick={() => navigate("/play", { state: { game: g.name, difficulty: "Adaptive" } })}
                  className="pixel-btn-gold mt-5 min-h-[48px] w-full px-4 py-2.5 text-base"
                >
                  {tr(language, "Play this game")}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* Recent Activity */}
      {progress && progress.recent_sessions.length > 0 && (
        <motion.section {...scrollReveal(0.12)} aria-labelledby="recent-heading" className="pixel-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 id="recent-heading" className="font-pixel text-lg text-[#FDE68A]">
              {tr(language, "Recent activity")}
            </h2>
            <button
              type="button"
              onClick={() => navigate("/progress")}
              className="min-h-[44px] px-3 py-1.5 rounded-xl text-[#FDE68A] hover:bg-[#211433] font-semibold"
            >
              {tr(language, "View full history")} →
            </button>
          </div>
          <div className="divide-y divide-[#63498C]/60">
            {progress.recent_sessions.slice(0, 5).map((s) => (
              <div key={s.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#4ADE80]" aria-hidden="true" />
                  <div>
                    <p className="font-bold text-[#FFFDF7]">{tr(language, s.game)}</p>
                    <p className="text-sm text-[#D8C7F2]">{s.date} · {s.difficulty}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-base font-semibold text-[#FDE68A]">
                  <span>{s.correct}/{s.total} ({s.score}%)</span>
                  <span className="text-sm text-[#D8C7F2] inline-flex items-center gap-1">
                    <Clock className="w-4 h-4" aria-hidden="true" />
                    {s.duration}s
                  </span>
                </div>
              </div>
            ))}
          </div>
        </motion.section>
      )}
    </div>
  );
}
