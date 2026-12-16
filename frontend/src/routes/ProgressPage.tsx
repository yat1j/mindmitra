import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Award, CheckCircle2, Clock, Download, Layers } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useApp } from "../app/AppContext";
import { api } from "../lib/api";
import { tr } from "../lib/i18n";
import { buildLocalProgress } from "../lib/localStore";
import type { ProgressData } from "../types/api";

export function ProgressPage() {
  const { activeProfile, language } = useApp();
  const reduceMotion = useReducedMotion();
  const [progress, setProgress] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeProfile) return;
    setLoading(true);
    api
      .getProgress(activeProfile.id)
      .then(setProgress)
      .catch(async () => {
        const local = await buildLocalProgress(activeProfile);
        setProgress(local);
      })
      .finally(() => setLoading(false));
  }, [activeProfile]);

  if (!activeProfile) return null;
  if (loading) return <p className="text-[#D8C7F2] py-8">Loading your progress...</p>;
  if (!progress) return null;

  const scoreJourney = [...progress.recent_sessions]
    .reverse()
    .map((s, idx) => ({ session: idx + 1, score: s.score, game: s.game }));

  const mixData = Object.entries(progress.activity_mix).map(([game, count]) => ({
    game,
    sessions: count,
  }));

  const fadeUp = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 8 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.22, delay, ease: "easeOut" },
        };

  return (
    <div className="space-y-8">
      <motion.section
        {...fadeUp(0)}
        className="pixel-card rounded-2xl p-6 sm:p-8"
      >
        <p className="font-pixel text-[11px] uppercase tracking-widest text-[#FDE68A] mb-2">
          {tr(language, "Personal Practice Record")}
        </p>
        <h1 className="font-pixel text-2xl sm:text-3xl text-[#FFFDF7]">{tr(language, "My Progress")}</h1>
        <p className="text-lg text-[#D8C7F2] mt-2">
          {tr(language, "A clear, encouraging picture of your practice journey — one session at a time.")}
        </p>
      </motion.section>

      {progress.sessions_completed === 0 ? (
        <section className="pixel-card rounded-2xl p-8 text-center space-y-2">
          <p className="font-pixel text-lg text-[#FDE68A]">{tr(language, "No completed sessions yet")}</p>
          <p className="text-base text-[#D8C7F2]">
            {tr(language, "Your progress insights and skill levels will appear here after your first completed activity.")}
          </p>
        </section>
      ) : (
        <>
          <motion.section
            {...fadeUp(0.05)}
            className="grid grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <div className="pixel-card rounded-2xl p-5">
              <div className="flex items-center justify-between text-[#D8C7F2] mb-2">
                <span className="text-sm font-semibold">{tr(language, "Sessions completed")}</span>
                <Layers className="w-4 h-4 text-[#FDE68A]" aria-hidden="true" />
              </div>
              <p className="font-pixel text-2xl sm:text-3xl text-[#FFFDF7]">{progress.sessions_completed}</p>
            </div>
            <div className="pixel-card rounded-2xl p-5">
              <div className="flex items-center justify-between text-[#D8C7F2] mb-2">
                <span className="text-sm font-semibold">{tr(language, "Average score")}</span>
                <Award className="w-4 h-4 text-[#FDE68A]" aria-hidden="true" />
              </div>
              <p className="font-pixel text-2xl sm:text-3xl text-[#FDE68A]">{progress.average_score}%</p>
            </div>
            <div className="pixel-card rounded-2xl p-5">
              <div className="flex items-center justify-between text-[#D8C7F2] mb-2">
                <span className="text-sm font-semibold">{tr(language, "Answer accuracy")}</span>
                <CheckCircle2 className="w-4 h-4 text-[#6EE7B7]" aria-hidden="true" />
              </div>
              <p className="font-pixel text-2xl sm:text-3xl text-[#6EE7B7]">{progress.answer_accuracy}%</p>
            </div>
            <div className="pixel-card rounded-2xl p-5">
              <div className="flex items-center justify-between text-[#D8C7F2] mb-2">
                <span className="text-sm font-semibold">{tr(language, "Practice time")}</span>
                <Clock className="w-4 h-4 text-[#8FB3FF]" aria-hidden="true" />
              </div>
              <p className="font-pixel text-2xl sm:text-3xl text-[#FFFDF7]">{progress.practice_minutes} min</p>
            </div>
          </motion.section>

          <motion.section {...fadeUp(0.1)} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="pixel-card rounded-2xl p-6">
              <h2 className="font-pixel text-lg text-[#FDE68A] mb-1">{tr(language, "Score Journey")}</h2>
              <p className="text-sm text-[#D8C7F2] mb-4">{tr(language, "Your latest sessions in the order played.")}</p>
              <div className="h-64" aria-label="Score journey chart">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={scoreJourney}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#63498C" vertical={false} />
                    <XAxis dataKey="session" stroke="#D8C7F2" tickLine={false} />
                    <YAxis domain={[0, 100]} stroke="#D8C7F2" tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#211433",
                        borderColor: "#63498C",
                        borderRadius: "12px",
                        color: "#FFFDF7",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="#F7C948"
                      strokeWidth={3}
                      dot={{ r: 4, fill: "#FDE68A" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="pixel-card rounded-2xl p-6">
              <h2 className="font-pixel text-lg text-[#FDE68A] mb-1">{tr(language, "Activity Mix")}</h2>
              <p className="text-sm text-[#D8C7F2] mb-4">{tr(language, "Sessions completed in each activity.")}</p>
              <div className="h-64" aria-label="Activity mix chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mixData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#63498C" vertical={false} />
                    <XAxis dataKey="game" stroke="#D8C7F2" tick={{ fontSize: 12 }} tickLine={false} />
                    <YAxis allowDecimals={false} stroke="#D8C7F2" tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#211433",
                        borderColor: "#63498C",
                        borderRadius: "12px",
                        color: "#FFFDF7",
                      }}
                    />
                    <Bar dataKey="sessions" fill="#5E8BF4" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </motion.section>

          <motion.section
            {...fadeUp(0.14)}
            className="pixel-card rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-pixel text-lg text-[#FDE68A]">{tr(language, "Skill-by-Skill Adaptive Snapshot")}</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#63498C] text-sm text-[#D8C7F2]">
                    <th className="py-2.5 pr-4">{tr(language, "Skill Area")}</th>
                    <th className="py-2.5 pr-4">{tr(language, "Current Level")}</th>
                    <th className="py-2.5 pr-4">{tr(language, "Questions")}</th>
                    <th className="py-2.5 pr-4">{tr(language, "Accuracy")}</th>
                    <th className="py-2.5">{tr(language, "Median Time")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#63498C]/60">
                  {progress.skills.map((sk) => (
                    <tr key={sk.skill}>
                      <td className="py-3 pr-4 font-bold text-[#FFFDF7]">{tr(language, sk.label)}</td>
                      <td className="py-3 pr-4">
                        {sk.attempts === 0 ? (
                          <span className="inline-block text-xs font-semibold px-2.5 py-1 rounded-full bg-[#211433] border border-[#63498C] text-[#D8C7F2]">
                            {tr(language, "Not started")}
                          </span>
                        ) : (
                          <span className="font-semibold text-[#FDE68A]">
                            {tr(language, "Level")} {sk.current_difficulty} / 5
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-[#FFFDF7]">{sk.attempts}</td>
                      <td className="py-3 pr-4 text-[#FFFDF7]">{sk.attempts ? `${sk.accuracy_percent}%` : "—"}</td>
                      <td className="py-3 text-[#FFFDF7]">
                        {sk.median_response_time_ms
                          ? `${(sk.median_response_time_ms / 1000).toFixed(1)}s`
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {progress.strongest_activity && (
              <p className="p-4 rounded-xl bg-[#1E473D] border border-[#2FB986] text-[#FFFDF7] font-semibold">
                {tr(
                  language,
                  "Your highest average so far is in {activity}. Keep exploring all five activities at your own pace."
                ).replace("{activity}", tr(language, progress.strongest_activity))}
              </p>
            )}
          </motion.section>

          <motion.section
            {...fadeUp(0.18)}
            className="pixel-card rounded-2xl p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-pixel text-lg text-[#FDE68A]">{tr(language, "Recent Sessions")}</h2>
              <button
                type="button"
                onClick={() => void api.exportProfileCsv(activeProfile.id)}
                className="min-h-[44px] px-4 py-2 rounded-xl border-2 border-[#63498C] bg-[#211433] hover:bg-[#3A2759] hover:border-[#F7C948] text-[#FFFDF7] font-semibold flex items-center gap-2 transition-colors"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>{tr(language, "Download CSV report")}</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#63498C] text-sm text-[#D8C7F2]">
                    <th className="py-2 pr-4">{tr(language, "Date")}</th>
                    <th className="py-2 pr-4">{tr(language, "Activity")}</th>
                    <th className="py-2 pr-4">{tr(language, "Mode")}</th>
                    <th className="py-2 pr-4">{tr(language, "Score")}</th>
                    <th className="py-2">{tr(language, "Duration")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#63498C]/60">
                  {progress.recent_sessions.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2.5 pr-4 text-sm text-[#D8C7F2]">{s.date}</td>
                      <td className="py-2.5 pr-4 font-semibold text-[#FFFDF7]">{tr(language, s.game)}</td>
                      <td className="py-2.5 pr-4 text-[#D8C7F2]">{tr(language, s.difficulty)}</td>
                      <td className="py-2.5 pr-4 font-bold text-[#FDE68A]">
                        {s.score}% ({s.correct}/{s.total})
                      </td>
                      <td className="py-2.5 text-[#FFFDF7]">{s.duration}s</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-sm text-[#D8C7F2]">
              {tr(language, "These figures describe game practice only. They are not clinical measurements and cannot diagnose or track dementia.")}
            </p>
          </motion.section>
        </>
      )}
    </div>
  );
}
