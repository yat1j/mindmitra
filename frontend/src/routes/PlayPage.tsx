import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  CheckCircle2,
  EyeOff,
  HelpCircle,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from "lucide-react";
import { useApp } from "../app/AppContext";
import { api, ApiError } from "../lib/api";
import { tr } from "../lib/i18n";
import { recordLocalSession } from "../lib/localStore";
import { cancelSpeech, parseSpokenCommand, speakText, speechLocale } from "../lib/speech";
import type { AnswerSubmitResult, GameInfo, PlayMode, SessionData } from "../types/api";

const DIFFICULTIES: Array<"Adaptive" | "Easy" | "Medium" | "Hard"> = [
  "Adaptive",
  "Easy",
  "Medium",
  "Hard",
];

function makeEventId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `evt_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function PlayPage() {
  const { activeProfile, language, voiceRate, voiceFeedback } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const initialState =
    (location.state as {
      game?: string;
      difficulty?: "Adaptive" | "Easy" | "Medium" | "Hard";
    } | null) || null;

  const [games, setGames] = useState<GameInfo[]>([]);
  const [selectedGame, setSelectedGame] = useState<string>(initialState?.game || "Sequence Safari");
  const [playMode, setPlayMode] = useState<PlayMode>("adaptive");
  const [difficulty, setDifficulty] = useState<"Adaptive" | "Easy" | "Medium" | "Hard">(
    initialState?.difficulty || "Adaptive"
  );
  const [gentleMode, setGentleMode] = useState<boolean>(activeProfile?.gentle_mode ?? false);
  const [questionCount, setQuestionCount] = useState<number>(5);

  const [session, setSession] = useState<SessionData | null>(null);
  const [studyHidden, setStudyHidden] = useState<boolean>(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<AnswerSubmitResult | null>(null);
  const [paused, setPaused] = useState<boolean>(false);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [hintsUsed, setHintsUsed] = useState<number>(0);

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [studyRemaining, setStudyRemaining] = useState<number>(15);
  const [answerRemaining, setAnswerRemaining] = useState<number>(15);
  const [questionTimedOut, setQuestionTimedOut] = useState<boolean>(false);

  const sessionStartRef = useRef<number>(Date.now());
  const questionStartRef = useRef<number>(Date.now());
  const unfocusedDuringQuestionRef = useRef<boolean>(false);
  const eventIdRef = useRef<string>(makeEventId());
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    api.listGames().then(setGames).catch(() => {});
    return () => cancelSpeech();
  }, []);

  // Re-fetch current question (and feedback if shown) in the new language if switched mid-session
  useEffect(() => {
    if (!session || session.status === "completed" || session.language === language) return;
    cancelSpeech();
    void api.getSession(session.id, language).then(setSession).catch(() => {});
    if (feedback && session.current_question && selectedOption !== null) {
      void api
        .submitAnswer(session.id, {
          event_id: eventIdRef.current,
          question_id: session.current_question.id,
          selected_index: selectedOption,
          response_time_ms: 1000,
          hints_used: hintsUsed,
          attempt_count: 1,
          paused_or_unfocused: paused || unfocusedDuringQuestionRef.current,
          language,
        })
        .then(setFeedback)
        .catch(() => {});
    }
  }, [language, session, feedback, selectedOption, hintsUsed, paused]);

  // Track tab blur so paused/unfocused time doesn't skew adaptive response-time stats
  useEffect(() => {
    const onVis = () => {
      if (document.hidden && session && session.status === "active") {
        unfocusedDuringQuestionRef.current = true;
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [session]);

  // Phase A (Study) & Phase B (Per-question Answer) independent timers
  useEffect(() => {
    if (!session || session.status !== "active" || paused || feedback || questionTimedOut || submitting) return;
    const q = session.current_question;
    if (!q) return;

    const isStudyPhase = Boolean(q.study_prompt) && !studyHidden;
    if (!session.timed_mode && !isStudyPhase) return;

    const id = window.setInterval(() => {
      if (isStudyPhase) {
        if (!session.timed_mode) return;
        setStudyRemaining((prev) => {
          if (prev <= 1) {
            window.clearInterval(id);
            cancelSpeech();
            setStudyHidden(true);
            return 0;
          }
          return prev - 1;
        });
      } else if (session.timed_mode) {
        setAnswerRemaining((prev) => {
          if (prev <= 1) {
            window.clearInterval(id);
            cancelSpeech();
            setQuestionTimedOut(true);
            void api.timeoutQuestion(session.id, q.id, "answer").then((updated) => {
              // Keep current_question visible until the player acknowledges the timeout
              setSession({ ...updated, current_question: q });
            });
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [session, paused, feedback, studyHidden, questionTimedOut, submitting]);

  const currentGameInfo = games.find((g) => g.name === selectedGame);
  const supportsStudyRecall =
    selectedGame === "Adaptive Mix" || Boolean(currentGameInfo?.supports_study_recall);

  const startRound = useCallback(async () => {
    if (!activeProfile) return;
    cancelSpeech();
    setLoading(true);
    setError(null);
    setFeedback(null);
    setSelectedOption(null);
    setStudyHidden(false);
    setPaused(false);
    setShowHint(false);
    setHintsUsed(0);
    setVoiceStatus(null);
    try {
      const effectiveDifficulty = playMode === "adaptive" ? "Adaptive" : difficulty;
      const created = await api.createSession({
        profile_id: activeProfile.id,
        game: selectedGame,
        mode: playMode,
        language,
        difficulty: effectiveDifficulty,
        gentle_mode: gentleMode,
        total_questions: questionCount,
        timed_mode: playMode === "timed",
        round_seconds: 120,
      });
      setSession(created);
      setStudyRemaining(created.study_time_sec || 15);
      setAnswerRemaining(created.question_time_sec || 15);
      setQuestionTimedOut(false);
      sessionStartRef.current = Date.now();
      questionStartRef.current = Date.now();
      unfocusedDuringQuestionRef.current = false;
      eventIdRef.current = makeEventId();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not start the activity.");
    } finally {
      setLoading(false);
    }
  }, [activeProfile, selectedGame, playMode, language, difficulty, gentleMode, questionCount]);

  const handleTogglePause = useCallback(async () => {
    if (!session) return;
    cancelSpeech();
    try {
      if (paused) {
        const resumed = await api.resumeSession(session.id);
        setSession(resumed);
        setPaused(false);
      } else {
        const pausedSess = await api.pauseSession(session.id);
        setSession(pausedSess);
        setPaused(true);
        unfocusedDuringQuestionRef.current = true;
      }
    } catch {
      setPaused(!paused);
    }
  }, [session, paused]);

  const handleSubmitAnswer = useCallback(async () => {
    if (!session || !session.current_question || selectedOption === null || submitting || feedback) {
      return;
    }
    cancelSpeech();
    setSubmitting(true);
    setError(null);
    const rtMs = Math.max(200, Date.now() - questionStartRef.current);
    try {
      const result = await api.submitAnswer(session.id, {
        event_id: eventIdRef.current,
        question_id: session.current_question.id,
        selected_index: selectedOption,
        response_time_ms: rtMs,
        hints_used: hintsUsed,
        attempt_count: 1,
        paused_or_unfocused: paused || unfocusedDuringQuestionRef.current,
        language,
      });
      setFeedback(result);
      if (voiceFeedback) {
        const spoken = result.is_correct
          ? `${tr(language, "Correct answer!")} ${result.explanation}`
          : `${result.correct_option}. ${result.explanation}`;
        speakText(spoken, language, voiceRate);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not submit your answer.");
    } finally {
      setSubmitting(false);
    }
  }, [session, selectedOption, submitting, feedback, hintsUsed, paused, voiceFeedback, language, voiceRate]);

  const handleNextQuestion = useCallback(async () => {
    if (!session || submitting) return;
    cancelSpeech();
    setSubmitting(true);
    setError(null);
    try {
      if (questionTimedOut && session.status === "completed") {
        const finished = await api.finishSession(
          session.id,
          Math.max(1, Math.round((Date.now() - sessionStartRef.current) / 1000)),
          false
        );
        await recordLocalSession({
          id: finished.id,
          profile_id: finished.profile_id,
          date: finished.started_at.slice(0, 16).replace("T", " "),
          game: finished.game,
          mode: finished.mode,
          language: finished.language,
          score: finished.score_percent,
          correct: finished.correct_count,
          total: finished.answered_count || finished.total_questions,
          difficulty: finished.requested_difficulty,
          duration: finished.duration_seconds,
        });
        setQuestionTimedOut(false);
        setSession(finished);
      } else if (feedback?.session_completed) {
        const elapsed = Math.max(1, Math.round((Date.now() - sessionStartRef.current) / 1000));
        const finished = await api.finishSession(session.id, elapsed, false);
        await recordLocalSession({
          id: finished.id,
          profile_id: finished.profile_id,
          date: finished.started_at.slice(0, 16).replace("T", " "),
          game: finished.game,
          mode: finished.mode,
          language: finished.language,
          score: finished.score_percent,
          correct: finished.correct_count,
          total: finished.answered_count || finished.total_questions,
          difficulty: finished.requested_difficulty,
          duration: finished.duration_seconds,
        });
        setSession(finished);
      } else {
        const nextSess = await api.nextQuestion(session.id, language);
        setSession(nextSess);
        setFeedback(null);
        setQuestionTimedOut(false);
        setStudyRemaining(nextSess.study_time_sec || 15);
        setAnswerRemaining(nextSess.question_time_sec || 15);
        setSelectedOption(null);
        setStudyHidden(false);
        setShowHint(false);
        setHintsUsed(0);
        setVoiceStatus(null);
        questionStartRef.current = Date.now();
        unfocusedDuringQuestionRef.current = false;
        eventIdRef.current = makeEventId();
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load the next question.");
    } finally {
      setSubmitting(false);
    }
  }, [session, submitting, feedback, language]);

  const handleReadAloud = useCallback(() => {
    if (!session?.current_question || !voiceFeedback) return;
    const q = session.current_question;
    const text =
      q.study_prompt && !studyHidden
        ? q.study_prompt
        : `${q.prompt}. ` + q.options.map((o, i) => `${String.fromCharCode(65 + i)}: ${o}`).join(". ");
    speakText(text, language, voiceRate);
  }, [session, studyHidden, language, voiceRate, voiceFeedback]);

  const handleVoiceInput = () => {
    if (!session?.current_question) return;
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: (e: { error?: string }) => void;
        onnomatch: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: (e: { error?: string }) => void;
        onnomatch: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };
    const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceStatus(tr(language, "Voice recognition is not supported in this browser. Please tap an option or use keys A–D."));
      return;
    }
    cancelSpeech();
    const rec = new Recognition();
    recognitionRef.current = rec;
    rec.lang = speechLocale(language);
    rec.interimResults = false;
    rec.maxAlternatives = 3;
    setIsListening(true);
    setVoiceStatus(tr(language, "Listening... say A, B, C, D, or the answer."));
    rec.onresult = (event) => {
      setIsListening(false);
      const transcript = event.results[0]?.[0]?.transcript || "";
      const parsed = parseSpokenCommand(transcript, session.current_question?.options || []);
      if (parsed.optionIndex !== null) {
        setSelectedOption(parsed.optionIndex);
        setVoiceStatus(
          `Heard "${transcript}" — selected option ${String.fromCharCode(65 + parsed.optionIndex)}.`
        );
      } else if (parsed.command === "repeat") {
        handleReadAloud();
        setVoiceStatus(`Heard "${transcript}" — reading question aloud.`);
      } else if (parsed.command === "pause") {
        if (!paused) void handleTogglePause();
      } else if (parsed.command === "resume") {
        if (paused) void handleTogglePause();
      } else if (parsed.command === "submit" && selectedOption !== null) {
        void handleSubmitAnswer();
      } else if (parsed.command === "next" && feedback) {
        void handleNextQuestion();
      } else {
        setVoiceStatus(`Heard "${transcript}". Please select an option or say A, B, C, D, or 'repeat'.`);
      }
    };
    rec.onnomatch = () => {
      setIsListening(false);
      setVoiceStatus("Could not match your voice to an option. Please try again or tap an option.");
    };
    rec.onerror = (ev) => {
      setIsListening(false);
      const code = ev?.error || "";
      if (code === "not-allowed" || code === "service-not-allowed") {
        setVoiceStatus("Microphone permission was denied. Please allow microphone access in your browser or tap an option.");
      } else if (code === "no-speech") {
        setVoiceStatus("No speech was detected. Please try again closer to the microphone.");
      } else if (code === "audio-capture") {
        setVoiceStatus("No microphone was found on this device. Please tap an option.");
      } else {
        setVoiceStatus("Voice recognition could not start. Please tap an option or use keys A–D.");
      }
    };
    rec.onend = () => {
      setIsListening(false);
    };
    try {
      rec.start();
    } catch {
      setIsListening(false);
      setVoiceStatus("Voice recognition could not start. Please tap an option or use keys A–D.");
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!session || session.status !== "active" || paused || feedback) return;
      const q = session.current_question;
      if (!q || (q.study_prompt && !studyHidden)) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const map: Record<string, number> = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3 };
      const key = e.key.toLowerCase();
      if (key in map && map[key] < q.options.length) {
        setSelectedOption(map[key]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [session, paused, feedback, studyHidden]);

  if (!activeProfile) return null;

  const q = session?.current_question || null;
  const isCompleted = session?.status === "completed" && !questionTimedOut;

  const modes: Array<{ id: PlayMode; label: string; available: boolean }> = [
    { id: "adaptive", label: tr(language, "Adaptive Practice"), available: true },
    { id: "relaxed", label: tr(language, "Relaxed Practice"), available: true },
    { id: "timed", label: tr(language, "Timed Challenge"), available: true },
    { id: "study_recall", label: tr(language, "Memory Study & Recall"), available: supportsStudyRecall },
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {!session && (
        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="pixel-card rounded-2xl p-6 sm:p-8 space-y-6"
        >
          <div>
            <h1 className="font-pixel text-2xl sm:text-3xl text-[#FDE68A] tracking-wide">
              {tr(language, "Choose an Activity")}
            </h1>
            <p className="text-lg text-[#D8C7F2] mt-2">
              Adaptive mode adjusts gently to your own pace and response history.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="game-select" className="block font-bold text-[#FFFDF7] mb-2">
                {tr(language, "Activity")}
              </label>
              <select
                id="game-select"
                value={selectedGame}
                onChange={(e) => {
                  setSelectedGame(e.target.value);
                  if (playMode === "study_recall" && e.target.value !== "Sequence Safari" && e.target.value !== "Adaptive Mix") {
                    setPlayMode("adaptive");
                  }
                }}
                className="pixel-input min-h-[48px] w-full px-4 py-2.5 text-lg font-medium"
              >
                <option value="Adaptive Mix">✨ {tr(language, "Adaptive Mix (Balanced variety)")}</option>
                {games.map((g) => (
                  <option key={g.id} value={g.name}>
                    {g.icon} {tr(language, g.name)} — {tr(language, g.domain)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block font-bold text-[#FFFDF7] mb-2">{tr(language, "Play Mode")}</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {modes
                  .filter((m) => m.available)
                  .map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPlayMode(m.id)}
                      aria-pressed={playMode === m.id}
                      className={`min-h-[48px] px-4 py-2 rounded-xl border-2 font-bold text-left transition-all ${
                        playMode === m.id
                          ? "border-[#F7C948] bg-[#F7C948] text-[#1F1833] shadow-sm"
                          : "border-[#63498C] bg-[#211433] text-[#FFFDF7] hover:bg-[#3A2759] hover:border-[#F7C948]/70"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
              </div>
            </div>

            {playMode !== "adaptive" && (
              <div>
                <span className="block font-bold text-[#FFFDF7] mb-2">{tr(language, "Difficulty")}</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {DIFFICULTIES.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDifficulty(d)}
                      aria-pressed={difficulty === d}
                      className={`min-h-[48px] px-4 py-2 rounded-xl border-2 font-bold transition-all ${
                        difficulty === d
                          ? "border-[#F7C948] bg-[#F7C948] text-[#1F1833] shadow-sm"
                          : "border-[#63498C] bg-[#211433] text-[#FFFDF7] hover:bg-[#3A2759] hover:border-[#F7C948]/70"
                      }`}
                    >
                      {tr(language, d)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="min-h-[48px] flex items-center gap-3 p-3.5 rounded-xl bg-[#211433] border-2 border-[#63498C] text-[#FFFDF7] cursor-pointer hover:border-[#F7C948]/70 transition-colors">
                <input
                  type="checkbox"
                  checked={gentleMode}
                  onChange={(e) => setGentleMode(e.target.checked)}
                  className="w-5 h-5 accent-[#F7C948]"
                />
                <span className="text-base font-semibold">{tr(language, "Gentle Mode (Caps at Balanced)")}</span>
              </label>

              <div className="p-3.5 rounded-xl bg-[#211433] border-2 border-[#63498C] text-[#FFFDF7] flex items-center justify-between gap-2">
                <label htmlFor="q-count" className="text-base font-semibold">
                  {tr(language, "Questions")}
                </label>
                <select
                  id="q-count"
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="min-h-[40px] px-2.5 rounded-lg border-2 border-[#63498C] bg-[#32224C] text-[#FFFDF7] font-bold"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={15}>15</option>
                </select>
              </div>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-[#FCA5A5] font-semibold">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={() => void startRound()}
            disabled={loading}
            className="pixel-btn-gold min-h-[52px] w-full px-6 py-3 text-xl"
          >
            {loading ? tr(language, "Preparing your activity...") : `▶ ${tr(language, "Start game")}`}
          </button>
        </motion.section>
      )}

      {session && !isCompleted && q && (
        <section aria-live="polite" className="space-y-5">
          <div className="pixel-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#D8C7F2]">
                {tr(language, q.game)} · {tr(language, "Level")} {q.difficulty} / 5
              </p>
              <p className="text-lg font-bold text-[#FDE68A]">
                {tr(language, "Questions")}: {Math.min(session.answered_count + (feedback ? 0 : 1), session.total_questions)} / {session.total_questions}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {session.timed_mode && (
                <span className="px-3 py-1.5 rounded-xl bg-[#F7C948] border-2 border-[#1F1833] font-pixel text-sm text-[#1F1833]">
                  ⏳ {q.study_prompt && !studyHidden ? studyRemaining : answerRemaining}s
                </span>
              )}
              <button
                type="button"
                onClick={() => void handleTogglePause()}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border-2 border-[#63498C] bg-[#211433] hover:bg-[#3A2759] hover:border-[#F7C948] text-[#FFFDF7] font-semibold flex items-center gap-1.5 transition-colors"
              >
                {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                <span>{paused ? tr(language, "Resume") : tr(language, "Pause")}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  cancelSpeech();
                  const elapsed = Math.max(1, Math.round((Date.now() - sessionStartRef.current) / 1000));
                  void api.finishSession(session.id, elapsed, false).then(setSession);
                }}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border-2 border-[#63498C] bg-[#211433] hover:bg-[#3A2759] hover:border-[#F7C948] text-[#FFFDF7] font-semibold transition-colors"
              >
                {tr(language, "Save & Exit")}
              </button>
            </div>
          </div>

          {paused ? (
            <div className="pixel-card rounded-2xl p-8 text-center space-y-4">
              <h2 className="font-pixel text-xl sm:text-2xl text-[#FDE68A]">{tr(language, "Game paused.")}</h2>
              <p className="text-lg text-[#D8C7F2]">{tr(language, "Take a break whenever you need. Your progress is safe.")}</p>
              <button
                type="button"
                onClick={() => void handleTogglePause()}
                className="pixel-btn-gold min-h-[48px] px-6 py-3 text-lg"
              >
                ▶ {tr(language, "Resume")}
              </button>
            </div>
          ) : q.study_prompt && !studyHidden ? (
            <div className="pixel-card border-2 border-[#F7C948] rounded-2xl p-6 sm:p-8 space-y-6">
              <p className="font-pixel text-xs uppercase tracking-wider text-[#FDE68A]">
                {tr(language, "Memory Challenge · Study the Display")}
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-[#FFFDF7] leading-relaxed bg-[#211433] p-5 rounded-xl border-2 border-[#63498C]">
                {q.study_prompt}
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    cancelSpeech();
                    setStudyHidden(true);
                  }}
                  className="pixel-btn-gold min-h-[48px] px-6 py-3 text-lg flex items-center gap-2"
                >
                  <EyeOff className="w-5 h-5" aria-hidden="true" />
                  <span>{tr(language, "Hide display — ask me the question")}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReadAloud}
                  className="min-h-[48px] px-4 py-3 rounded-xl border-2 border-[#63498C] bg-[#211433] hover:bg-[#3A2759] text-[#FFFDF7] font-semibold flex items-center gap-2 transition-colors"
                >
                  <Volume2 className="w-5 h-5" aria-hidden="true" />
                  <span>{tr(language, "Read question")}</span>
                </button>
              </div>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={q.id}
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className="pixel-card rounded-2xl p-6 sm:p-8 space-y-6"
              >
              {q.selection_explanation && (
                <div className="text-sm text-[#D8C7F2] inline-flex items-center gap-1.5 font-medium">
                  <Sparkles className="w-4 h-4 text-[#FDE68A]" aria-hidden="true" />
                  <span>{q.selection_explanation}</span>
                </div>
              )}

              <h2 className="text-2xl sm:text-3xl font-bold text-[#FFFDF7] leading-snug">
                {q.prompt}
              </h2>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleReadAloud}
                  className="min-h-[44px] px-4 py-2 rounded-xl border-2 border-[#63498C] bg-[#211433] hover:bg-[#3A2759] hover:border-[#F7C948] text-[#FFFDF7] font-semibold flex items-center gap-2 transition-colors"
                >
                  <Volume2 className="w-5 h-5" aria-hidden="true" />
                  <span>{tr(language, "Read question")}</span>
                </button>
                <button
                  type="button"
                  onClick={handleVoiceInput}
                  aria-pressed={isListening}
                  className={`min-h-[44px] px-4 py-2 rounded-xl border-2 font-semibold flex items-center gap-2 transition-colors ${
                    isListening
                      ? "border-[#F7C948] bg-[#F7C948] text-[#1F1833]"
                      : "border-[#63498C] bg-[#211433] hover:bg-[#3A2759] hover:border-[#F7C948] text-[#FFFDF7]"
                  }`}
                >
                  <Mic className="w-5 h-5" aria-hidden="true" />
                  <span>{isListening ? tr(language, "Listening... Tap to stop") : tr(language, "Record spoken answer")}</span>
                </button>
                {!feedback && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!showHint) {
                        setHintsUsed((h) => h + 1);
                        if (
                          q.hint_eliminated_index !== null &&
                          q.hint_eliminated_index !== undefined &&
                          selectedOption === q.hint_eliminated_index
                        ) {
                          setSelectedOption(null);
                        }
                      }
                      setShowHint(!showHint);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl border-2 border-[#63498C] bg-[#211433] hover:bg-[#3A2759] hover:border-[#F7C948] text-[#FFFDF7] font-semibold flex items-center gap-2 transition-colors"
                  >
                    <HelpCircle className="w-5 h-5" aria-hidden="true" />
                    <span>{tr(language, "Gentle Hint")}</span>
                  </button>
                )}
              </div>

              {voiceStatus && (
                <p className="text-sm font-medium text-[#FDE68A] bg-[#211433] border border-[#63498C] px-4 py-2 rounded-xl">
                  {voiceStatus}
                </p>
              )}

              {showHint && !feedback && (
                <p role="status" className="text-base text-[#FDE68A] bg-[#211433] border-2 border-[#F7C948]/60 px-4 py-3 rounded-xl font-semibold">
                  {q.hint_text || tr(language, "Tip: Read each choice carefully and rule out any option that clearly does not fit.")}
                </p>
              )}

              <div role="radiogroup" aria-label={tr(language, "Choose one answer")} className="space-y-3">
                {q.options.map((opt, idx) => {
                  const letter = String.fromCharCode(65 + idx);
                  const isSelected = selectedOption === idx;
                  const isEliminatedByHint = showHint && !feedback && q.hint_eliminated_index === idx;
                  const isCorrectOption = feedback?.correct_index === idx;
                  const isWrongSelected = feedback && isSelected && !feedback.is_correct;

                  let style = "border-[#63498C] bg-[#211433] hover:bg-[#3A2759] hover:border-[#F7C948]/80 text-[#FFFDF7]";
                  if (feedback) {
                    if (isCorrectOption) {
                      style = "border-[#2FB986] bg-[#1E473D] text-[#FFFDF7]";
                    } else if (isWrongSelected) {
                      style = "border-[#F59E0B] bg-[#4A3018] text-[#FDE68A]";
                    }
                  } else if (isEliminatedByHint) {
                    style = "border-[#4B3873] bg-[#1B102B] text-[#9A89B8] opacity-55 line-through cursor-not-allowed";
                  } else if (isSelected) {
                    style = "border-[#F7C948] bg-[#3E2A61] text-[#FDE68A] ring-2 ring-[#F7C948]/40";
                  }

                  return (
                    <motion.button
                      key={`${q.id}_${idx}`}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={Boolean(feedback) || submitting || isEliminatedByHint}
                      whileHover={reduceMotion || feedback || isEliminatedByHint ? undefined : { scale: 1.01, x: 3 }}
                      whileTap={reduceMotion || feedback || isEliminatedByHint ? undefined : { scale: 0.99 }}
                      onClick={() => setSelectedOption(idx)}
                      className={`min-h-[56px] w-full text-left px-5 py-3.5 rounded-xl border-2 font-semibold text-lg flex items-center justify-between gap-3 transition-colors ${style}`}
                    >
                      <span>
                        <span className="inline-block w-8 font-bold text-[#FDE68A]">{letter}.</span>
                        {opt}
                      </span>
                      {feedback && isCorrectOption && (
                        <CheckCircle2 className="w-6 h-6 text-[#6EE7B7] shrink-0" aria-label="Correct option" />
                      )}
                      {feedback && isWrongSelected && (
                        <XCircle className="w-6 h-6 text-[#FCD34D] shrink-0" aria-label="Selected option" />
                      )}
                    </motion.button>
                  );
                })}
              </div>

              {error && (
                <p role="alert" className="text-[#FCA5A5] font-semibold">
                  {error}
                </p>
              )}

              {!feedback && !questionTimedOut ? (
                <button
                  type="button"
                  disabled={selectedOption === null || submitting}
                  onClick={() => void handleSubmitAnswer()}
                  className="pixel-btn-forest min-h-[52px] w-full px-6 py-3 disabled:opacity-50 text-lg"
                >
                  {submitting ? tr(language, "Checking...") : tr(language, "Submit answer")}
                </button>
              ) : questionTimedOut && !feedback ? (
                <div className="space-y-4 pt-2 border-t border-[#63498C]">
                  <div role="status" className="p-4 rounded-xl border-2 bg-[#3F2A1D] border-[#F59E0B] text-[#FDE68A]">
                    <p className="font-bold text-lg">✗ {tr(language, "Time's up — Unanswered (0 points)")}</p>
                    <p className="text-base mt-1 text-[#FFFDF7]">{tr(language, "No worries — your unanswered question was skipped without penalty.")}</p>
                  </div>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleNextQuestion()}
                    className="pixel-btn-gold min-h-[52px] w-full px-6 py-3 text-lg"
                  >
                    {session.answered_count >= session.total_questions
                      ? `${tr(language, "See Round Results")} →`
                      : `${tr(language, "Next question")} →`}
                  </button>
                </div>
              ) : feedback ? (
                <div className="space-y-4 pt-2 border-t border-[#63498C]">
                  <div
                    role="status"
                    className={`p-4 rounded-xl border-2 ${
                      feedback.is_correct
                        ? "bg-[#1E473D] border-[#2FB986] text-[#FFFDF7]"
                        : "bg-[#3F2A1D] border-[#F59E0B] text-[#FDE68A]"
                    }`}
                  >
                    <p className="font-bold text-lg">
                      {feedback.is_correct
                        ? `✓ ${tr(language, "Correct answer!")}`
                        : `${tr(language, "Good try")} — ${feedback.correct_option}.`}
                    </p>
                    <p className="text-base mt-1 text-[#FFFDF7]/95">{feedback.explanation}</p>
                  </div>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleNextQuestion()}
                    className="pixel-btn-gold min-h-[52px] w-full px-6 py-3 text-lg"
                  >
                    {feedback.session_completed ? `${tr(language, "See Round Results")} →` : `${tr(language, "Next question")} →`}
                  </button>
                </div>
              ) : null}
              </motion.div>
            </AnimatePresence>
          )}
        </section>
      )}

      {session && isCompleted && (
        <motion.section
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="pixel-card rounded-2xl p-6 sm:p-8 space-y-6"
        >
          <div>
            <h1 className="font-pixel text-2xl sm:text-3xl text-[#FDE68A]">{tr(language, "Round results")}</h1>
            <p className="text-lg text-[#D8C7F2] mt-2">
              {tr(language, "Well done for taking time to practise today. Your results have been saved.")}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[#211433] border-2 border-[#63498C] rounded-2xl p-5">
              <p className="text-sm font-semibold text-[#D8C7F2]">{tr(language, "Final score")}</p>
              <p className="font-pixel text-2xl sm:text-3xl text-[#FDE68A] mt-2">{session.score_percent}%</p>
            </div>
            <div className="bg-[#211433] border-2 border-[#63498C] rounded-2xl p-5">
              <p className="text-sm font-semibold text-[#D8C7F2]">{tr(language, "Questions answered")}</p>
              <p className="font-pixel text-2xl sm:text-3xl text-[#FFFDF7] mt-2">
                {session.correct_count} / {session.answered_count || session.total_questions}
              </p>
            </div>
            <div className="bg-[#211433] border-2 border-[#63498C] rounded-2xl p-5">
              <p className="text-sm font-semibold text-[#D8C7F2]">{tr(language, "Time taken")}</p>
              <p className="font-pixel text-2xl sm:text-3xl text-[#FFFDF7] mt-2">{session.duration_seconds}s</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setSession(null)}
              className="pixel-btn-gold min-h-[48px] px-6 py-3 flex items-center gap-2"
            >
              <RotateCcw className="w-5 h-5" aria-hidden="true" />
              <span>{tr(language, "Play again")}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/progress")}
              className="pixel-btn-sky min-h-[48px] px-6 py-3"
            >
              View {tr(language, "My Progress")}
            </button>
          </div>
        </motion.section>
      )}
    </div>
  );
}
