import type { Language } from "../types/api";

export function speechLocale(language: Language): string {
  if (language === "ಕನ್ನಡ") return "kn-IN";
  if (language === "हिन्दी") return "hi-IN";
  return "en-IN";
}

export function cancelSpeech(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.pause();
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function speakText(text: string, language: Language, rate = 0.9): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const locale = speechLocale(language);
    utterance.lang = locale;
    utterance.rate = Math.max(0.65, Math.min(1.25, rate));
    utterance.volume = 1;
    const voices = synth.getVoices();
    const preferred = voices.find((v) =>
      v.lang?.toLowerCase().startsWith(locale.toLowerCase())
    );
    if (preferred) utterance.voice = preferred;
    synth.speak(utterance);
  } catch {
    // Graceful no-op if browser blocks TTS
  }
}

export function parseSpokenCommand(
  transcript: string,
  options: string[]
): {
  optionIndex: number | null;
  command: "repeat" | "pause" | "resume" | "next" | "submit" | null;
} {
  const spoken = transcript.trim().toLowerCase();
  const commands: Record<"repeat" | "pause" | "resume" | "next" | "submit", string[]> = {
    repeat: ["repeat", "say again", "read again", "फिर से", "दोहराओ", "ಮತ್ತೆ ಓದು", "ಮತ್ತೊಮ್ಮೆ"],
    pause: ["pause", "रुको", "ವಿರಾಮ", "ನಿಲ್ಲಿಸು"],
    resume: ["resume", "continue", "फिर शुरू", "ಮುಂದುವರಿಸಿ"],
    next: ["next", "अगला", "ಮುಂದಿನ", "ಮುಂದೆ"],
    submit: ["submit", "confirm", "जमा", "ಉತ್ತರ ಸಲ್ಲಿಸಿ"],
  };
  for (const [cmd, phrases] of Object.entries(commands) as Array<
    ["repeat" | "pause" | "resume" | "next" | "submit", string[]]
  >) {
    if (phrases.some((p) => spoken.includes(p))) {
      return { optionIndex: null, command: cmd };
    }
  }
  const match = spoken.match(/\b(?:option\s*)?(a|ay|b|bee|c|see|sea|d|dee|1|2|3|4|one|two|three|four)\b/);
  const letters: Record<string, number> = {
    a: 0,
    ay: 0,
    "1": 0,
    one: 0,
    b: 1,
    bee: 1,
    "2": 1,
    two: 1,
    c: 2,
    see: 2,
    sea: 2,
    "3": 2,
    three: 2,
    d: 3,
    dee: 3,
    "4": 3,
    four: 3,
  };
  if (match && match[1] in letters) {
    return { optionIndex: letters[match[1]], command: null };
  }
  for (let i = 0; i < options.length; i++) {
    const candidate = options[i].toLowerCase().trim();
    if (candidate && (candidate.includes(spoken) || spoken.includes(candidate))) {
      return { optionIndex: i, command: null };
    }
  }
  return { optionIndex: null, command: null };
}
