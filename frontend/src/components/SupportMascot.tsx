import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Loader2, Mic, Send, Volume2, X } from "lucide-react";
import { useApp } from "../app/AppContext";
import { api } from "../lib/api";
import { cancelSpeech, speakText, speechLocale } from "../lib/speech";
import type { Language } from "../types/api";

interface ChatMessage {
  id: string;
  sender: "user" | "mitra";
  text: string;
}

const MASCOT_COPY: Record<
  Language,
  {
    buttonLabel: string;
    title: string;
    subtitle: string;
    greeting: string;
    placeholder: string;
    chips: string[];
    listening: string;
    micUnsupported: string;
  }
> = {
  English: {
    buttonLabel: "Ask Mitra",
    title: "Mitra · App Guide",
    subtitle: "Ask anything about MindMitra games, PIN, or caregiver linking",
    greeting: "Hello! I'm Mitra. Ask me anything about playing games, hints, voice controls, or linking a caregiver.",
    placeholder: "Type or tap mic to ask...",
    chips: ["How do I play Sequence Safari?", "How do I link a caregiver?", "How does Adaptive mode work?"],
    listening: "Listening... speak your question.",
    micUnsupported: "Voice input is not supported in this browser. Please type your question.",
  },
  ಕನ್ನಡ: {
    buttonLabel: "ಮಿತ್ರನನ್ನು ಕೇಳಿ",
    title: "ಮಿತ್ರ · ಆ್ಯಪ್ ಮಾರ್ಗದರ್ಶಿ",
    subtitle: "ಆಟಗಳು, ಪಿನ್ ಅಥವಾ ಪಾಲಕರ ಜೋಡಣೆ ಬಗ್ಗೆ ಏನನ್ನಾದರೂ ಕೇಳಿ",
    greeting: "ನಮಸ್ಕಾರ! ನಾನು ಮಿತ್ರ. ಆಟಗಳು, ಸುಳಿವುಗಳು, ಧ್ವನಿ ನಿಯಂತ್ರಣ ಅಥವಾ ಪಾಲಕರನ್ನು ಜೋಡಿಸುವ ಬಗ್ಗೆ ಕೇಳಿ.",
    placeholder: "ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಮೈಕ್ ಒತ್ತಿ...",
    chips: ["ಸೀಕ್ವೆನ್ಸ್ ಸಫಾರಿ ಹೇಗೆ ಆಡುವುದು?", "ಪಾಲಕರನ್ನು ಹೇಗೆ ಜೋಡಿಸುವುದು?", "ಹೊಂದಾಣಿಕೆ ವಿಧಾನ ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ?"],
    listening: "ಆಲಿಸಲಾಗುತ್ತಿದೆ... ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಹೇಳಿ.",
    micUnsupported: "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಬೆಂಬಲಿತವಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಟೈಪ್ ಮಾಡಿ.",
  },
  हिन्दी: {
    buttonLabel: "मित्र से पूछें",
    title: "मित्र · ऐप गाइड",
    subtitle: "खेल, पिन या देखभालकर्ता जोड़ने के बारे में कुछ भी पूछें",
    greeting: "नमस्ते! मैं मित्र हूँ। मुझसे खेल खेलने, संकेत, आवाज़ या देखभालकर्ता जोड़ने के बारे में पूछें।",
    placeholder: "लिखें या माइक दबाएँ...",
    chips: ["सीक्वेंस सफारी कैसे खेलें?", "देखभालकर्ता को कैसे जोड़ें?", "अनुकूलित मोड कैसे काम करता है?"],
    listening: "सुन रहा हूँ... अपना प्रश्न बोलें।",
    micUnsupported: "इस ब्राउज़र में वॉइस इनपुट समर्थित नहीं है। कृपया लिखकर पूछें।",
  },
};

function PixelOwl({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="3" y="2" width="2" height="2" fill="#FDE68A" />
      <rect x="11" y="2" width="2" height="2" fill="#FDE68A" />
      <rect x="3" y="4" width="10" height="9" fill="#5E8BF4" />
      <rect x="4" y="5" width="8" height="7" fill="#7CA3FF" />
      <rect x="4" y="6" width="3" height="3" fill="#FFFDF7" />
      <rect x="9" y="6" width="3" height="3" fill="#FFFDF7" />
      <rect x="5" y="7" width="1" height="1" fill="#1F1833" />
      <rect x="10" y="7" width="1" height="1" fill="#1F1833" />
      <rect x="7" y="9" width="2" height="2" fill="#F7C948" />
      <rect x="5" y="13" width="2" height="1" fill="#F7C948" />
      <rect x="9" y="13" width="2" height="1" fill="#F7C948" />
    </svg>
  );
}

export function SupportMascot() {
  const { language, voiceFeedback, voiceRate } = useApp();
  const reduceMotion = useReducedMotion();
  const copy = MASCOT_COPY[language] || MASCOT_COPY.English;

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const recRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    if (open) {
      listEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open]);

  useEffect(() => {
    if (!voiceFeedback) {
      cancelSpeech();
    }
  }, [voiceFeedback]);

  const askQuestion = async (rawText: string) => {
    const q = rawText.trim();
    if (!q || loading) return;
    setStatusNote(null);
    setInput("");
    const userMsg: ChatMessage = { id: `u_${Date.now()}`, sender: "user", text: q };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);
    try {
      const res = await api.askAssistant(q, language);
      const botMsg: ChatMessage = { id: `m_${Date.now()}`, sender: "mitra", text: res.answer };
      setMessages((prev) => [...prev, botMsg]);
      if (voiceFeedback) {
        speakText(res.answer, language, voiceRate);
      }
    } catch {
      const fallback = copy.greeting;
      setMessages((prev) => [...prev, { id: `m_${Date.now()}`, sender: "mitra", text: fallback }]);
      if (voiceFeedback) {
        speakText(fallback, language, voiceRate);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void askQuestion(input);
  };

  const handleVoiceAsk = () => {
    if (listening && recRef.current) {
      try {
        recRef.current.stop();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        maxAlternatives: number;
        onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };
    const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Recognition) {
      setStatusNote(copy.micUnsupported);
      return;
    }
    cancelSpeech();
    const rec = new Recognition();
    recRef.current = rec;
    rec.lang = speechLocale(language);
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    setListening(true);
    setStatusNote(copy.listening);
    rec.onresult = (event) => {
      setListening(false);
      setStatusNote(null);
      const transcript = event.results[0]?.[0]?.transcript || "";
      if (transcript.trim()) {
        void askQuestion(transcript);
      }
    };
    rec.onerror = () => {
      setListening(false);
      setStatusNote(copy.micUnsupported);
    };
    rec.onend = () => {
      setListening(false);
    };
    try {
      rec.start();
    } catch {
      setListening(false);
      setStatusNote(copy.micUnsupported);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.section
            aria-label={copy.title}
            initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="pixel-card w-[min(92vw,370px)] rounded-2xl border-2 border-[#F7C948] shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="bg-[#211433] border-b border-[#63498C] px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <PixelOwl size={30} />
                <div className="min-w-0">
                  <h2 className="font-pixel text-sm text-[#FDE68A] truncate">{copy.title}</h2>
                  <p className="text-xs text-[#D8C7F2] truncate">{copy.subtitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  cancelSpeech();
                  setOpen(false);
                }}
                aria-label="Close Mitra helper"
                className="min-h-[36px] min-w-[36px] rounded-lg border border-[#63498C] bg-[#32224C] hover:border-[#F7C948] text-[#FFFDF7] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages */}
            <div className="p-3.5 space-y-3 max-h-72 overflow-y-auto bg-[#2A1B3D]/95">
              <div className="bg-[#211433] border border-[#63498C] rounded-xl p-3 text-sm text-[#FFFDF7]">
                {copy.greeting}
              </div>

              {messages.length === 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {copy.chips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => void askQuestion(chip)}
                      className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-[#63498C] bg-[#32224C] hover:border-[#F7C948] text-[#FDE68A] text-left transition-colors"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}

              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl p-3 text-sm leading-relaxed ${
                    m.sender === "user"
                      ? "bg-[#3E2A61] border border-[#F7C948]/50 text-[#FDE68A] ml-6"
                      : "bg-[#211433] border border-[#63498C] text-[#FFFDF7] mr-4"
                  }`}
                >
                  <p>{m.text}</p>
                  {m.sender === "mitra" && voiceFeedback && (
                    <button
                      type="button"
                      onClick={() => speakText(m.text, language, voiceRate)}
                      className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-[#FDE68A] hover:underline"
                    >
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Listen</span>
                    </button>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-[#D8C7F2] px-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#FDE68A]" />
                  <span>Mitra is thinking...</span>
                </div>
              )}
              <div ref={listEndRef} />
            </div>

            {statusNote && (
              <p className="px-3.5 py-1.5 text-xs font-medium text-[#FDE68A] bg-[#211433] border-t border-[#63498C]">
                {statusNote}
              </p>
            )}

            {/* Input */}
            <form
              onSubmit={handleSubmit}
              className="p-2.5 bg-[#211433] border-t border-[#63498C] flex items-center gap-2"
            >
              <button
                type="button"
                onClick={handleVoiceAsk}
                aria-label="Speak question to Mitra"
                aria-pressed={listening}
                className={`min-h-[42px] min-w-[42px] rounded-xl border-2 flex items-center justify-center transition-colors shrink-0 ${
                  listening
                    ? "border-[#F7C948] bg-[#F7C948] text-[#1F1833]"
                    : "border-[#63498C] bg-[#32224C] hover:border-[#F7C948] text-[#FFFDF7]"
                }`}
              >
                <Mic className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={copy.placeholder}
                className="pixel-input min-h-[42px] flex-1 px-3 py-1.5 text-sm min-w-0"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                aria-label="Send question"
                className="pixel-btn-gold min-h-[42px] min-w-[42px] px-3 flex items-center justify-center disabled:opacity-50 shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Mascot Button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="pixel-btn-gold min-h-[52px] px-4 py-2 flex items-center gap-2.5 shadow-xl"
      >
        <PixelOwl size={28} />
        <span className="font-pixel text-sm">{copy.buttonLabel}</span>
      </button>
    </div>
  );
}
