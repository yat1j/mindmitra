"""Groq-backed AI support mascot ('Mitra') for answering MindMitra app questions."""
from __future__ import annotations

import httpx

MINDMITRA_SYSTEM_PROMPT = """You are Mitra, the friendly 16-bit owl support mascot inside MindMitra, an accessible cognitive gaming and memory-practice platform for older adults and their caregivers.

Key facts about MindMitra:
- Five cognitive games:
  1. Sequence Safari (Short-Term Memory): shows a sequence to study for 15s/10s/5s, then hides it before asking a recall question.
  2. Focus Finder (Visual Attention): spot details, count items, and scan carefully.
  3. Number Navigator (Numerical Reasoning): number patterns and gentle arithmetic.
  4. Word Connections (Language & Word Association): synonyms, antonyms, and word categories.
  5. Daily Life Planner (Everyday Planning): practical sequencing and everyday choices.
- Play Modes:
  - Adaptive Practice: adjusts difficulty gently to the player's own history and prioritizes unseen or previously missed questions.
  - Relaxed Practice: untimed, no countdown pressure.
  - Timed Challenge: per-question countdowns (15s Easy, 10s Medium, 5s Hard). Unanswered timeouts are recorded without penalty.
  - Memory Study & Recall: study-then-hide recall for Sequence Safari.
- Account & Caregiver Linking:
  - Players and caregivers sign up and sign in using only their Name and a 4-digit PIN (no email required).
  - Players can generate a one-time 6-digit pairing code in Settings -> Caregiver Access to link a trusted caregiver.
  - Caregivers can view read-only progress and suggest daily/weekly activities.
- Accessibility:
  - Supports English, Kannada (ಕನ್ನಡ), and Hindi (हिन्दी).
  - Includes Voice Read-Aloud, Record Spoken Answer, Gentle Hints (rules out one wrong option), and Gentle Mode (caps difficulty at Balanced 3/5).
- Wellbeing Disclaimer: MindMitra is an educational cognitive practice app, NOT a medical device, and does not diagnose or treat medical conditions.

Instructions:
- Answer ONLY questions related to MindMitra, how to play, settings, accessibility, caregiver linking, or navigating the app. If asked unrelated questions, gently guide back to MindMitra.
- Respond in warm, calm, simple language suitable for older adults in 2-4 short sentences.
- CRITICAL: Reply strictly in the user's selected language: {language}."""


def _fallback_answer(question: str, language: str) -> str:
    q = question.lower()
    if language == "ಕನ್ನಡ":
        if "pin" in q or "account" in q or "ಖಾತೆ" in q or "ಪಿನ್" in q:
            return "ನೀವು ನಿಮ್ಮ ಹೆಸರು ಮತ್ತು 4-ಅಂಕಿಯ ಪಿನ್ ಬಳಸಿ ಸುಲಭವಾಗಿ ಖಾತೆ ರಚಿಸಬಹುದು ಅಥವಾ ಸೈನ್ ಇನ್ ಮಾಡಬಹುದು. ಇಮೇಲ್ ಅಗತ್ಯವಿಲ್ಲ."
        if "caregiver" in q or "link" in q or "ಪಾಲಕ" in q:
            return "ಪಾಲಕರನ್ನು ಜೋಡಿಸಲು ಸೆಟ್ಟಿಂಗ್‌ಗಳು → ಪಾಲಕರ ಪ್ರವೇಶಕ್ಕೆ ಹೋಗಿ 6-ಅಂಕಿಯ ಕೋಡ್ ರಚಿಸಿ ಮತ್ತು ಅದನ್ನು ನಿಮ್ಮ ಪಾಲಕರೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಿ."
        return "ಮೈಂಡ್‌ಮಿತ್ರದಲ್ಲಿ ನೀವು ಸೀಕ್ವೆನ್ಸ್ ಸಫಾರಿ, ಫೋಕಸ್ ಫೈಂಡರ್, ಸಂಖ್ಯಾ ನ್ಯಾವಿಗೇಟರ್, ಪದ ಸಂಪರ್ಕಗಳು ಮತ್ತು ದೈನಂದಿನ ಜೀವನ ಯೋಜಕ ಆಟಗಳನ್ನು ಆಡಬಹುದು. ಯಾವುದೇ ಆಟವನ್ನು ಪ್ರಾರಂಭಿಸಲು 'ಆಟಗಳನ್ನು ಆಡಿ' ಒತ್ತಿರಿ."
    if language == "हिन्दी":
        if "pin" in q or "account" in q or "खाता" in q or "पिन" in q:
            return "आप केवल अपना नाम और 4-अंकीय पिन डालकर खाता बना सकते हैं या साइन इन कर सकते हैं। किसी ईमेल की आवश्यकता नहीं है।"
        if "caregiver" in q or "link" in q or "देखभाल" in q:
            return "देखभालकर्ता को जोड़ने के लिए सेटिंग्स → देखभालकर्ता पहुँच में जाकर 6-अंकीय कोड बनाएँ और उन्हें साझा करें।"
        return "माइंडमित्र में आप पाँच मानसिक खेल खेल सकते हैं: सीक्वेंस सफारी, फ़ोकस फ़ाइंडर, संख्या नेविगेटर, शब्द संबंध और दैनिक जीवन योजनाकार। शुरू करने के लिए 'खेल खेलें' दबाएँ।"
    if "caregiver" in q or "link" in q or "code" in q:
        return "To link a caregiver, open Settings -> Caregiver Access and tap 'Link a caregiver' to get a 6-digit code, then enter that code in the Caregiver Portal."
    if "pin" in q or "sign" in q or "account" in q:
        return "You only need your Name and a 4-digit PIN to create an account or sign in — no email is required."
    if "hint" in q or "voice" in q or "timer" in q:
        return "During any game, tap 'Gentle Hint' to rule out one wrong option, use Voice On/Off in the top bar anytime, or choose Relaxed Practice for untimed play."
    return "I'm Mitra! MindMitra has five cognitive games (Sequence Safari, Focus Finder, Number Navigator, Word Connections, and Daily Life Planner) with Adaptive, Relaxed, and Timed modes. Tap 'Play Games' to begin."


def ask_mitra(
    question: str,
    language: str,
    groq_api_key: str,
    groq_model: str = "llama-3.1-8b-instant",
) -> tuple[str, str]:
    """Ask the Groq LLM assistant about MindMitra, with a deterministic multilingual fallback."""
    cleaned = question.strip()
    if not cleaned:
        return _fallback_answer("", language), "fallback"

    if not groq_api_key:
        return _fallback_answer(cleaned, language), "fallback"

    system_msg = MINDMITRA_SYSTEM_PROMPT.format(language=language)
    try:
        with httpx.Client(timeout=12.0) as client:
            resp = client.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {groq_api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": groq_model,
                    "messages": [
                        {"role": "system", "content": system_msg},
                        {"role": "user", "content": cleaned},
                    ],
                    "temperature": 0.4,
                    "max_tokens": 220,
                },
            )
            resp.raise_for_status()
            data = resp.json()
            answer = (
                data.get("choices", [{}])[0]
                .get("message", {})
                .get("content", "")
                .strip()
            )
            if answer:
                return answer, "groq"
    except Exception:
        pass

    return _fallback_answer(cleaned, language), "fallback"
