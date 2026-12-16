import type { Language } from "../types/api";

const TRANSLATIONS: Record<Language, Record<string, string>> = {
  English: {},
  ಕನ್ನಡ: {
    // Brand & Header
    "Cognitive Engagement & Memory Support": "ಅರಿವಿನ ಅಭ್ಯಾಸ ಮತ್ತು ಸ್ಮರಣಶಕ್ತಿ ಬೆಂಬಲ",
    "Offline Local Mode": "ಆಫ್‌ಲೈನ್ ಸ್ಥಳೀಯ ವಿಧಾನ",
    "Voice On": "ಧ್ವನಿ ಆನ್",
    "Voice Off": "ಧ್ವನಿ ಆಫ್",
    Language: "ಭಾಷೆ",
    "Switch player": "ಆಟಗಾರರನ್ನು ಬದಲಿಸಿ",

    // Navigation
    Home: "ಮುಖಪುಟ",
    "Play Games": "ಆಟಗಳನ್ನು ಆಡಿ",
    "My Progress": "ನನ್ನ ಪ್ರಗತಿ",
    "Caregiver Dashboard": "ಪಾಲಕರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
    Settings: "ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
    About: "ನಮ್ಮ ಬಗ್ಗೆ",

    // Landing & Profile Gate
    "Cognitive Engagement Platform": "ಅರಿವಿನ ಅಭ್ಯಾಸ ವೇದಿಕೆ",
    "Welcome to MindMitra": "ಮೈಂಡ್‌ಮಿತ್ರಕ್ಕೆ ಸ್ವಾಗತ",
    "Choose your profile or create a new one to begin. Designed for older adults with calm pacing, clear choices, and everyday mental activities.":
      "ಪ್ರಾರಂಭಿಸಲು ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ಹೊಸದನ್ನು ರಚಿಸಿ. ಹಿರಿಯರಿಗಾಗಿ ಶಾಂತ ವೇಗ ಮತ್ತು ಸ್ಪಷ್ಟ ಆಯ್ಕೆಗಳೊಂದಿಗೆ ವಿನ್ಯಾಸಗೊಳಿಸಲಾಗಿದೆ.",
    "Five Everyday Activities": "ಐದು ದೈನಂದಿನ ಚಟುವಟಿಕೆಗಳು",
    "Memory recall, visual attention, number patterns, word connections, and daily planning.":
      "ನೆನಪಿನ ಶಕ್ತಿ, ದೃಶ್ಯ ಗಮನ, ಸಂಖ್ಯೆ ಮಾದರಿಗಳು, ಪದ ಸಂಪರ್ಕಗಳು ಮತ್ತು ದೈನಂದಿನ ಯೋಜನೆ.",
    "English, हिन्दी & ಕನ್ನಡ + Voice": "ಇಂಗ್ಲಿಷ್, ಹಿಂದಿ ಮತ್ತು ಕನ್ನಡ + ಧ್ವನಿ",
    "Read questions aloud, answer by voice or touch, and switch languages anytime from the header.":
      "ಪ್ರಶ್ನೆಗಳನ್ನು ಗಟ್ಟಿಯಾಗಿ ಓದಿ, ಧ್ವನಿ ಅಥವಾ ಸ್ಪರ್ಶದಿಂದ ಉತ್ತರಿಸಿ ಮತ್ತು ಮೇಲಿನಿಂದ ಯಾವಾಗ ಬೇಕಾದರೂ ಭಾಷೆ ಬದಲಿಸಿ.",
    "Local-First & Private": "ಸ್ಥಳೀಯ ಮತ್ತು ಖಾಸಗಿ",
    "No email or sign-up required. Add an optional 4-digit PIN if you want profile privacy.":
      "ಇಮೇಲ್ ಅಥವಾ ಸೈನ್-ಅಪ್ ಅಗತ್ಯವಿಲ್ಲ. ಗೌಪ್ಯತೆಗಾಗಿ ಐಚ್ಛಿಕ 4-ಅಂಕಿಯ ಪಿನ್ ಸೇರಿಸಬಹುದು.",
    "Create a player profile": "ಆಟಗಾರರ ಪ್ರೊಫೈಲ್ ರಚಿಸಿ",
    "Enter a name and pick an avatar to start playing immediately.":
      "ತಕ್ಷಣ ಆಡಲು ಹೆಸರು ನಮೂದಿಸಿ ಮತ್ತು ಅವತಾರ ಆಯ್ಕೆಮಾಡಿ.",
    Name: "ಹೆಸರು",
    "Optional 4-digit PIN": "ಐಚ್ಛಿಕ 4-ಅಂಕಿಯ ಪಿನ್",
    "Leave blank for no PIN": "ಪಿನ್ ಬೇಡದಿದ್ದರೆ ಖಾಲಿ ಬಿಡಿ",
    Avatar: "ಅವತಾರ",
    "Gentle Mode": "ಸೌಮ್ಯ ವಿಧಾನ",
    "Keeps questions calm and caps adaptive difficulty at Balanced":
      "ಪ್ರಶ್ನೆಗಳನ್ನು ಶಾಂತವಾಗಿರಿಸುತ್ತದೆ ಮತ್ತು ಕಠಿಣತೆಯನ್ನು ಸಮತೋಲಿತ ಮಟ್ಟಕ್ಕೆ ಸೀಮಿತಗೊಳಿಸುತ್ತದೆ",
    "Create profile": "ಪ್ರೊಫೈಲ್ ರಚಿಸಿ",
    "Saving profile...": "ಪ್ರೊಫೈಲ್ ಉಳಿಸಲಾಗುತ್ತಿದೆ...",
    "Choose a player": "ಆಟಗಾರರನ್ನು ಆಯ್ಕೆಮಾಡಿ",
    Play: "ಆಡಿ",
    "Open Games Dashboard": "ಆಟಗಳ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಿರಿ",
    "Enter 4-digit PIN": "4-ಅಂಕಿಯ ಪಿನ್ ನಮೂದಿಸಿ",
    Unlock: "ಅನ್‌ಲಾಕ್ ಮಾಡಿ",
    Cancel: "ರದ್ದುಮಾಡಿ",
    "Loading player profiles...": "ಆಟಗಾರರ ಪ್ರೊಫೈಲ್‌ಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...",

    // Home Dashboard
    Welcome: "ಸ್ವಾಗತ",
    "Take your time and enjoy today's gentle cognitive activities at your own pace.":
      "ನಿಮ್ಮ ಸಮಯ ತೆಗೆದುಕೊಂಡು ಇಂದಿನ ಶಾಂತ ಅರಿವಿನ ಚಟುವಟಿಕೆಗಳನ್ನು ನಿಮ್ಮದೇ ವೇಗದಲ್ಲಿ ಆನಂದಿಸಿ.",
    "Today's practice": "ಇಂದಿನ ಅಭ್ಯಾಸ",
    activities: "ಚಟುವಟಿಕೆಗಳು",
    "Suggested for you today": "ಇಂದು ನಿಮಗಾಗಿ ಸೂಚಿಸಲಾದುದು",
    "Start activity": "ಚಟುವಟಿಕೆ ಪ್ರಾರಂಭಿಸಿ",
    "Ready for your first session": "ನಿಮ್ಮ ಮೊದಲ ಸುತ್ತಿಗೆ ಸಿದ್ಧ",
    "Your progress summary will appear here after you complete your first activity. Choose any game below to begin.":
      "ನಿಮ್ಮ ಮೊದಲ ಚಟುವಟಿಕೆ ಪೂರ್ಣಗೊಂಡ ನಂತರ ಪ್ರಗತಿ ಸಾರಾಂಶ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ. ಪ್ರಾರಂಭಿಸಲು ಕೆಳಗಿನ ಯಾವುದೇ ಆಟವನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
    "Games played": "ಆಡಿದ ಆಟಗಳು",
    "Average score": "ಸರಾಸರಿ ಅಂಕ",
    "Best score": "ಅತ್ಯುತ್ತಮ ಅಂಕ",
    "Game types": "ಆಟಗಳ ವಿಧಗಳು",
    "Cognitive Activities": "ಅರಿವಿನ ಚಟುವಟಿಕೆಗಳು",
    "Try an Adaptive Mix Round": "ಹೊಂದಾಣಿಕೆ ಮಿಶ್ರ ಸುತ್ತನ್ನು ಪ್ರಯತ್ನಿಸಿ",
    Recommended: "ಶಿಫಾರಸು ಮಾಡಲಾಗಿದೆ",
    "Play this game": "ಈ ಆಟವನ್ನು ಆಡಿ",
    "Recent activity": "ಇತ್ತೀಚಿನ ಚಟುವಟಿಕೆ",
    "View full history": "ಪೂರ್ಣ ಇತಿಹಾಸ ನೋಡಿ",

    // Games metadata
    "Sequence Safari": "ಸೀಕ್ವೆನ್ಸ್ ಸಫಾರಿ",
    "Focus Finder": "ಫೋಕಸ್ ಫೈಂಡರ್",
    "Number Navigator": "ಸಂಖ್ಯಾ ನ್ಯಾವಿಗೇಟರ್",
    "Word Connections": "ಪದ ಸಂಪರ್ಕಗಳು",
    "Daily Life Planner": "ದೈನಂದಿನ ಜೀವನ ಯೋಜಕ",
    Memory: "ನೆನಪು",
    Attention: "ಗಮನ",
    Reasoning: "ತರ್ಕ",
    Language_Domain: "ಭಾಷೆ",
    Planning: "ಯೋಜನೆ",

    // Play & Configuration
    "Choose an Activity": "ಒಂದು ಚಟುವಟಿಕೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ",
    "Adaptive mode adjusts gently to your own pace and response history.":
      "ಹೊಂದಾಣಿಕೆ ವಿಧಾನವು ನಿಮ್ಮ ವೇಗ ಮತ್ತು ಉತ್ತರದ ಇತಿಹಾಸಕ್ಕೆ ತಕ್ಕಂತೆ ಬದಲಾಗುತ್ತದೆ.",
    Activity: "ಚಟುವಟಿಕೆ",
    "Play Mode": "ಆಟದ ವಿಧಾನ",
    "Relaxed Practice": "ಶಾಂತ ಅಭ್ಯಾಸ",
    "Timed Challenge": "ಸಮಯದ ಸವಾಲು",
    "Adaptive Practice": "ಹೊಂದಾಣಿಕೆಯ ಅಭ್ಯಾಸ",
    "Memory Study & Recall": "ನೆನಪಿನ ಅಧ್ಯಯನ ಮತ್ತು ಸ್ಮರಣೆ",
    Difficulty: "ಕಠಿಣತೆಯ ಮಟ್ಟ",
    Easy: "ಸುಲಭ",
    Medium: "ಮಧ್ಯಮ",
    Hard: "ಕಠಿಣ",
    Adaptive: "ಹೊಂದಾಣಿಕೆ",
    Questions: "ಪ್ರಶ್ನೆಗಳು",
    "Start game": "ಆಟ ಪ್ರಾರಂಭಿಸಿ",
    "Read question": "ಪ್ರಶ್ನೆಯನ್ನು ಓದಿ",
    "Record spoken answer": "ಮಾತಿನ ಉತ್ತರ ದಾಖಲಿಸಿ",
    "Gentle Hint": "ಸಣ್ಣ ಸುಳಿವು",
    "Choose one answer": "ಒಂದು ಉತ್ತರ ಆಯ್ಕೆಮಾಡಿ",
    "Submit answer": "ಉತ್ತರ ಸಲ್ಲಿಸಿ",
    "Next question": "ಮುಂದಿನ ಪ್ರಶ್ನೆ",
    Pause: "ವಿರಾಮ",
    Resume: "ಮುಂದುವರಿಸಿ",
    "Save & Exit": "ಉಳಿಸಿ ಮತ್ತು ನಿರ್ಗಮಿಸಿ",
    "Correct answer!": "ಸರಿಯಾದ ಉತ್ತರ!",
    "Game paused.": "ಆಟ ವಿರಾಮದಲ್ಲಿದೆ.",
    "Round results": "ಸುತ್ತಿನ ಫಲಿತಾಂಶ",
    "Final score": "ಅಂತಿಮ ಅಂಕ",
    "Play again": "ಮತ್ತೆ ಆಡಿ",
    "Hide display — ask me the question": "ಪರದೆಯನ್ನು ಮರೆಮಾಡಿ — ಪ್ರಶ್ನೆ ಕೇಳಿ",
    "Memory Challenge · Study the Display": "ನೆನಪಿನ ಸವಾಲು · ಪರದೆಯನ್ನು ಗಮನಿಸಿ",

    // Progress & Caregiver
    "Personal Practice Record": "ವೈಯಕ್ತಿಕ ಅಭ್ಯಾಸ ದಾಖಲೆ",
    "No completed sessions yet": "ಇನ್ನೂ ಪೂರ್ಣಗೊಂಡ ಸುತ್ತುಗಳಿಲ್ಲ",
    "Sessions completed": "ಪೂರ್ಣಗೊಂಡ ಸುತ್ತುಗಳು",
    "Answer accuracy": "ಉತ್ತರ ನಿಖರತೆ",
    "Practice time": "ಅಭ್ಯಾಸದ ಸಮಯ",
    "Score Journey": "ಅಂಕಗಳ ಪಯಣ",
    "Activity Mix": "ಚಟುವಟಿಕೆ ಮಿಶ್ರಣ",
    "Skill-by-Skill Adaptive Snapshot": "ಕೌಶಲ್ಯವಾರು ಹೊಂದಾಣಿಕೆ ಚಿತ್ರಣ",
    "Not started": "ಪ್ರಾರಂಭಿಸಿಲ್ಲ",
    "Recent Sessions": "ಇತ್ತೀಚಿನ ಸುತ್ತುಗಳು",
    "Download CSV report": "CSV ವರದಿ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ",
    "Caregiver Overview": "ಪಾಲಕರ ಸಾರಾಂಶ",
    "Download caregiver report (CSV)": "ಪಾಲಕರ ವರದಿ (CSV) ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ",

    // Game Descriptions & Domains
    "Remember the order of numbers, letters and everyday items.":
      "ಸಂಖ್ಯೆಗಳು, ಅಕ್ಷರಗಳು ಮತ್ತು ದೈನಂದಿನ ವಸ್ತುಗಳ ಕ್ರಮವನ್ನು ನೆನಪಿಡಿ.",
    "Notice details, scan carefully and find the target.":
      "ವಿವರಗಳನ್ನು ಗಮನಿಸಿ, ಎಚ್ಚರಿಕೆಯಿಂದ ಹುಡುಕಿ ಮತ್ತು ಗುರಿಯನ್ನು ಕಂಡುಹಿಡಿಯಿರಿ.",
    "Discover number patterns and solve gentle logic challenges.":
      "ಸಂಖ್ಯಾ ಮಾದರಿಗಳನ್ನು ಕಂಡುಹಿಡಿಯಿರಿ ಮತ್ತು ಸರಳ ತರ್ಕ ಸವಾಲುಗಳನ್ನು ಬಿಡಿಸಿ.",
    "Build word associations, identify meanings and spot categories.":
      "ಪದಗಳ ಸಂಬಂಧವನ್ನು ತಿಳಿಯಿರಿ, ಅರ್ಥಗಳನ್ನು ಗುರುತಿಸಿ ಮತ್ತು ಗುಂಪುಗಳನ್ನು ಹುಡುಕಿ.",
    "Use everyday reasoning to organise steps and make practical choices.":
      "ಹಂತಗಳನ್ನು ಜೋಡಿಸಲು ಮತ್ತು ಪ್ರಾಯೋಗಿಕ ಆಯ್ಕೆಗಳನ್ನು ಮಾಡಲು ದೈನಂದಿನ ತರ್ಕವನ್ನು ಬಳಸಿ.",

    // Extra Landing, Dashboard & Gameplay Phrases
    "Your personal world of cognitive games and memory practice.":
      "ಅರಿವಿನ ಆಟಗಳು ಮತ್ತು ನೆನಪಿನ ಅಭ್ಯಾಸದ ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ಜಗತ್ತು.",
    "I'm here to play": "ನಾನು ಆಡಲು ಬಂದಿದ್ದೇನೆ",
    "Enjoy memory games, discover new challenges, and build your own practice journey.":
      "ನೆನಪಿನ ಆಟಗಳನ್ನು ಆನಂದಿಸಿ, ಹೊಸ ಸವಾಲುಗಳನ್ನು ಅನ್ವೇಷಿಸಿ ಮತ್ತು ನಿಮ್ಮ ಅಭ್ಯಾಸ ಪಯಣವನ್ನು ನಿರ್ಮಿಸಿ.",
    "I'm a caregiver": "ನಾನು ಪಾಲಕ/ಪಾಲಕಿ",
    "Connect with the people you support and follow their cognitive-game activity and progress.":
      "ನೀವು ಬೆಂಬಲಿಸುವವರೊಂದಿಗೆ ಸಂಪರ್ಕ ಸಾಧಿಸಿ ಮತ್ತು ಅವರ ಅರಿವಿನ ಆಟಗಳ ಪ್ರಗತಿಯನ್ನು ಗಮನಿಸಿ.",
    "Create a player account": "ಆಟಗಾರರ ಖಾತೆ ರಚಿಸಿ",
    "Sign in as a player": "ಆಟಗಾರರಾಗಿ ಸೈನ್ ಇನ್ ಮಾಡಿ",
    "Create a caregiver account": "ಪಾಲಕರ ಖಾತೆ ರಚಿಸಿ",
    "Sign in as a caregiver": "ಪಾಲಕರಾಗಿ ಸೈನ್ ಇನ್ ಮಾಡಿ",
    "Sign Out": "ಸೈನ್ ಔಟ್",
    "Player World": "ಆಟಗಾರರ ಜಗತ್ತು",
    "Caregiver Portal": "ಪಾಲಕರ ಪೋರ್ಟಲ್",
    "Your Name": "ನಿಮ್ಮ ಹೆಸರು",
    "4-Digit PIN": "4-ಅಂಕಿಯ ಪಿನ್",
    "Choose Your Pixel Avatar": "ನಿಮ್ಮ ಪಿಕ್ಸೆಲ್ ಅವತಾರ ಆಯ್ಕೆಮಾಡಿ",
    "Stay signed in on this device": "ಈ ಸಾಧನದಲ್ಲಿ ಸೈನ್ ಇನ್ ಆಗಿರಿ",
    "Create Account": "ಖಾತೆ ರಚಿಸಿ",
    "Sign In": "ಸೈನ್ ಇನ್",
    Back: "ಹಿಂದಕ್ಕೆ",
    Show: "ತೋರಿಸಿ",
    Hide: "ಮರೆಮಾಡಿ",
    "Adaptive Mix (Balanced variety)": "ಹೊಂದಾಣಿಕೆ ಮಿಶ್ರಣ (ಸಮತೋಲಿತ ವೈವಿಧ್ಯ)",
    "Gentle Mode (Caps at Balanced)": "ಸೌಮ್ಯ ವಿಧಾನ (ಸಮತೋಲಿತ ಮಟ್ಟದವರೆಗೆ)",
    "Preparing your activity...": "ನಿಮ್ಮ ಚಟುವಟಿಕೆಯನ್ನು ಸಿದ್ಧಪಡಿಸಲಾಗುತ್ತಿದೆ...",
    Level: "ಮಟ್ಟ",
    "Take a break whenever you need. Your progress is safe.":
      "ನಿಮಗೆ ಬೇಕಾದಾಗ ವಿರಾಮ ತೆಗೆದುಕೊಳ್ಳಿ. ನಿಮ್ಮ ಪ್ರಗತಿ ಸುರಕ್ಷಿತವಾಗಿದೆ.",
    "Checking...": "ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ...",
    "Time's up for this question": "ಈ ಪ್ರಶ್ನೆಗೆ ಸಮಯ ಮುಗಿದಿದೆ",
    "No worries — your unanswered question was skipped without penalty.":
      "ಚಿಂತಿಸಬೇಡಿ — ಉತ್ತರಿಸದ ಪ್ರಶ್ನೆಯನ್ನು ಯಾವುದೇ ದಂಡವಿಲ್ಲದೆ ಬಿಡಲಾಗಿದೆ.",
    "See Round Results": "ಸುತ್ತಿನ ಫಲಿತಾಂಶ ನೋಡಿ",
    "Good try": "ಉತ್ತಮ ಪ್ರಯತ್ನ",
    "Well done for taking time to practise today. Your results have been saved.":
      "ಇಂದು ಅಭ್ಯಾಸ ಮಾಡಲು ಸಮಯ ನೀಡಿದ್ದಕ್ಕೆ ಅಭಿನಂದನೆಗಳು. ನಿಮ್ಮ ಫಲಿತಾಂಶಗಳನ್ನು ಉಳಿಸಲಾಗಿದೆ.",
    "Questions answered": "ಉತ್ತರಿಸಿದ ಪ್ರಶ್ನೆಗಳು",
    "Time taken": "ತೆಗೆದುಕೊಂಡ ಸಮಯ",
    "Tip: Read each choice carefully and rule out any option that clearly does not fit.":
      "ಸಲಹೆ: ಪ್ರತಿಯೊಂದು ಆಯ್ಕೆಯನ್ನು ಎಚ್ಚರಿಕೆಯಿಂದ ಓದಿ ಮತ್ತು ಹೊಂದಾಣಿಕೆಯಾಗದ ಆಯ್ಕೆಯನ್ನು ತೆಗೆದುಹಾಕಿ.",
    "Play Today's Activity": "ಇಂದಿನ ಚಟುವಟಿಕೆ ಆಡಿ",
    "Explore all five cognitive activities. Pick a specific skill or let Adaptive Mix choose for you.":
      "ಎಲ್ಲಾ ಐದು ಅರಿವಿನ ಚಟುವಟಿಕೆಗಳನ್ನು ಅನ್ವೇಷಿಸಿ. ನಿರ್ದಿಷ್ಟ ಕೌಶಲ್ಯವನ್ನು ಆರಿಸಿ ಅಥವಾ ಹೊಂದಾಣಿಕೆ ಮಿಶ್ರಣವನ್ನು ಬಳಸಿ.",
    "Caregiver Suggestions": "ಪಾಲಕರ ಸಲಹೆಗಳು",
    "Your Progress": "ನಿಮ್ಮ ಪ್ರಗತಿ",
    Continue: "ಮುಂದುವರಿಸಿ",
    Open: "ತೆರೆಯಿರಿ",
    "Very Gentle": "ಬಹಳ ಸರಳ",
    Balanced: "ಸಮತೋಲಿತ",
    Challenging: "ಸವಾಲಿನ",
    Advanced: "ಉನ್ನತ",
    "Short-Term Memory": "ಅಲ್ಪಾವಧಿ ನೆನಪು",
    "Visual Attention": "ದೃಶ್ಯ ಗಮನ",
    "Numerical Reasoning": "ಸಂಖ್ಯಾ ತರ್ಕ",
    "Language & Word Association": "ಭಾಷೆ ಮತ್ತು ಪದ ಸಂಬಂಧ",
    "Everyday Planning": "ದೈನಂದಿನ ಯೋಜನೆ",
    "This activity exercises a skill you haven't practised as much recently.":
      "ಈ ಚಟುವಟಿಕೆಯು ನೀವು ಇತ್ತೀಚೆಗೆ ಕಡಿಮೆ ಅಭ್ಯಾಸ ಮಾಡಿದ ಕೌಶಲ್ಯವನ್ನು ಬಲಪಡಿಸುತ್ತದೆ.",
    "Your recent answers suggest extra calm practice here will help.":
      "ನಿಮ್ಮ ಇತ್ತೀಚಿನ ಉತ್ತರಗಳ ಪ್ರಕಾರ ಇಲ್ಲಿ ಸ್ವಲ್ಪ ಹೆಚ್ಚಿನ ಶಾಂತ ಅಭ್ಯಾಸ ಸಹಾಯಕವಾಗುತ್ತದೆ.",
    "You're doing steadily well — this offers a fresh challenge.":
      "ನೀವು ಸ್ಥಿರವಾಗಿ ಉತ್ತಮವಾಗಿ ಆಡುತ್ತಿದ್ದೀರಿ — ಇದು ನಿಮಗೆ ಹೊಸ ಸವಾಲನ್ನು ನೀಡುತ್ತದೆ.",
    "Great consistency — let's enjoy a different activity for variety.":
      "ಅದ್ಭುತ ನಿರಂತರತೆ — ವೈವಿಧ್ಯಕ್ಕಾಗಿ ಬೇರೊಂದು ಚಟುವಟಿಕೆಯನ್ನು ಆನಂದಿಸೋಣ.",
    "This revisits a topic you practised earlier to keep it fresh.":
      "ನೀವು ಹಿಂದೆ ಅಭ್ಯಾಸ ಮಾಡಿದ ವಿಷಯವನ್ನು ನೆನಪಿನಲ್ಲಿಡಲು ಇದು ಸಹಾಯ ಮಾಡುತ್ತದೆ.",
    "A clear, encouraging picture of your practice journey — one session at a time.":
      "ನಿಮ್ಮ ಅಭ್ಯಾಸ ಪಯಣದ ಸ್ಪಷ್ಟ ಮತ್ತು ಪ್ರೋತ್ಸಾಹದಾಯಕ ಚಿತ್ರಣ — ಒಂದೊಂದೇ ಸುತ್ತಿನಲ್ಲಿ.",
    "Your progress insights and skill levels will appear here after your first completed activity.":
      "ನಿಮ್ಮ ಮೊದಲ ಚಟುವಟಿಕೆ ಪೂರ್ಣಗೊಂಡ ನಂತರ ಪ್ರಗತಿ ವಿವರಗಳು ಮತ್ತು ಕೌಶಲ್ಯ ಮಟ್ಟಗಳು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ.",
    "Preferred Language": "ಆದ್ಯತೆಯ ಭಾಷೆ",
    "Keeps adaptive difficulty capped at Balanced (level 3 of 5).":
      "ಹೊಂದಾಣಿಕೆ ಕಠಿಣತೆಯನ್ನು ಸಮತೋಲಿತ ಮಟ್ಟಕ್ಕೆ (5 ರಲ್ಲಿ 3) ಸೀಮಿತಗೊಳಿಸುತ್ತದೆ.",
    "Read Answer Feedback Aloud": "ಉತ್ತರದ ವಿವರಣೆಯನ್ನು ಗಟ್ಟಿಯಾಗಿ ಓದಿ",
    "Automatically speaks explanations after you submit an answer.":
      "ನೀವು ಉತ್ತರ ಸಲ್ಲಿಸಿದ ನಂತರ ವಿವರಣೆಯನ್ನು ತಾನಾಗಿಯೇ ಓದಿ ಹೇಳುತ್ತದೆ.",
    "Voice Speaking Speed": "ಧ್ವನಿ ಮಾತನಾಡುವ ವೇಗ",
    "Caregiver Access": "ಪಾಲಕರ ಪ್ರವೇಶ",
    "Generate a one-time 6-digit pairing code to share with a trusted caregiver. They can view your progress summaries without changing your account.":
      "ನಂಬಿಕಸ್ಥ ಪಾಲಕರೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಲು ಒಂದು ಬಾರಿ ಬಳಸುವ 6-ಅಂಕಿಯ ಜೋಡಣೆ ಕೋಡ್ ರಚಿಸಿ. ಅವರು ನಿಮ್ಮ ಖಾತೆಯನ್ನು ಬದಲಾಯಿಸದೆ ನಿಮ್ಮ ಪ್ರಗತಿಯನ್ನು ನೋಡಬಹುದು.",
    "Link a caregiver (Generate 6-digit code)": "ಪಾಲಕರನ್ನು ಜೋಡಿಸಿ (6-ಅಂಕಿಯ ಕೋಡ್ ರಚಿಸಿ)",
    "Share this code with a caregiver you trust to connect your accounts.":
      "ನಿಮ್ಮ ಖಾತೆಗಳನ್ನು ಜೋಡಿಸಲು ಈ ಕೋಡ್ ಅನ್ನು ನೀವು ನಂಬುವ ಪಾಲಕರೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಿ.",
    "Single-use · expires in 15 minutes": "ಒಂದು ಬಾರಿ ಬಳಕೆ · 15 ನಿಮಿಷಗಳಲ್ಲಿ ಅವಧಿ ಮುಗಿಯುತ್ತದೆ",
    "Connected Caregivers": "ಸಂಪರ್ಕಿತ ಪಾಲಕರು",
    "Revoke access": "ಪ್ರವೇಶ ಹಿಂಪಡೆಯಿರಿ",
    "How Activities & Modes Work": "ಚಟುವಟಿಕೆಗಳು ಮತ್ತು ವಿಧಾನಗಳು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತವೆ",
    "Privacy & Wellbeing": "ಗೌಪ್ಯತೆ ಮತ್ತು ಯೋಗಕ್ಷೇಮ",
    "MindMitra is a calm, accessible cognitive engagement platform featuring five activities: Sequence Safari, Focus Finder, Number Navigator, Word Connections, and Daily Life Planner.":
      "ಮೈಂಡ್‌ಮಿತ್ರ ಒಂದು ಶಾಂತ, ಸುಲಭವಾಗಿ ಬಳಸಬಹುದಾದ ಅರಿವಿನ ಅಭ್ಯಾಸ ವೇದಿಕೆಯಾಗಿದ್ದು, ಐದು ಚಟುವಟಿಕೆಗಳನ್ನು ಒಳಗೊಂಡಿದೆ: ಸೀಕ್ವೆನ್ಸ್ ಸಫಾರಿ, ಫೋಕಸ್ ಫೈಂಡರ್, ಸಂಖ್ಯಾ ನ್ಯಾವಿಗೇಟರ್, ಪದ ಸಂಪರ್ಕಗಳು ಮತ್ತು ದೈನಂದಿನ ಜೀವನ ಯೋಜಕ.",
    "Its adaptive engine adjusts question difficulty and topic variety gently to your own pace using your practice history, without harsh timers or clinical scoring.":
      "ಇದರ ಹೊಂದಾಣಿಕೆ ಎಂಜಿನ್ ನಿಮ್ಮ ಅಭ್ಯಾಸದ ಇತಿಹಾಸವನ್ನು ಬಳಸಿ ಪ್ರಶ್ನೆಗಳ ಕಠಿಣತೆ ಮತ್ತು ವಿಷಯ ವೈವಿಧ್ಯವನ್ನು ನಿಮ್ಮದೇ ವೇಗಕ್ಕೆ ತಕ್ಕಂತೆ ಮೃದುವಾಗಿ ಹೊಂದಿಸುತ್ತದೆ.",
    "You can choose Adaptive Practice (automatically tailored to your recent answers), Relaxed Practice (no timer), Timed Challenge (15s / 10s / 5s per-question countdowns with pause and resume), or Memory Study & Recall.":
      "ನೀವು ಹೊಂದಾಣಿಕೆಯ ಅಭ್ಯಾಸ, ಶಾಂತ ಅಭ್ಯಾಸ (ಸಮಯ ಮಿತಿಯಿಲ್ಲದೆ), ಸಮಯದ ಸವಾಲು (ಪ್ರತಿ ಪ್ರಶ್ನೆಗೆ 15s / 10s / 5s), ಅಥವಾ ನೆನಪಿನ ಅಧ್ಯಯನ ಮತ್ತು ಸ್ಮರಣೆಯನ್ನು ಆಯ್ಕೆಮಾಡಬಹುದು.",
    "Time's up — Unanswered (0 points)": "ಸಮಯ ಮುಗಿದಿದೆ — ಉತ್ತರಿಸಿಲ್ಲ (0 ಅಂಕ)",
    "Listening... Tap to stop": "ಆಲಿಸಲಾಗುತ್ತಿದೆ... ನಿಲ್ಲಿಸಲು ಒತ್ತಿರಿ",
    "Listening... say A, B, C, D, or the answer.": "ಆಲಿಸಲಾಗುತ್ತಿದೆ... A, B, C, D ಅಥವಾ ಉತ್ತರವನ್ನು ಹೇಳಿ.",
    "Voice recognition is not supported in this browser. Please tap an option or use keys A–D.":
      "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಬೆಂಬಲಿತವಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಆಯ್ಕೆಯನ್ನು ಸ್ಪರ್ಶಿಸಿ ಅಥವಾ A–D ಕೀಗಳನ್ನು ಬಳಸಿ.",
    Player: "ಆಟಗಾರ",
    Caregiver: "ಪಾಲಕ",
    "Please wait...": "ದಯವಿಟ್ಟು ನಿರೀಕ್ಷಿಸಿ...",
    "Create Player Account": "ಆಟಗಾರರ ಖಾತೆ ರಚಿಸಿ",
    "Sign In as Player": "ಆಟಗಾರರಾಗಿ ಸೈನ್ ಇನ್ ಮಾಡಿ",
    "Create Caregiver Account": "ಪಾಲಕರ ಖಾತೆ ರಚಿಸಿ",
    "Sign In as Caregiver": "ಪಾಲಕರಾಗಿ ಸೈನ್ ಇನ್ ಮಾಡಿ",
    "4 digits (e.g. 1234)": "4 ಅಂಕಿಗಳು (ಉದಾ. 1234)",
    "Please enter your name.": "ದಯವಿಟ್ಟು ನಿಮ್ಮ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.",
    "Please enter a 4-digit PIN (numbers only).": "ದಯವಿಟ್ಟು 4-ಅಂಕಿಯ ಪಿನ್ ನಮೂದಿಸಿ (ಸಂಖ್ಯೆಗಳು ಮಾತ್ರ).",
    "Your latest sessions in the order played.": "ನೀವು ಆಡಿದ ಕ್ರಮದಲ್ಲಿ ಇತ್ತೀಚಿನ ಸುತ್ತುಗಳು.",
    "Sessions completed in each activity.": "ಪ್ರತಿ ಚಟುವಟಿಕೆಯಲ್ಲಿ ಪೂರ್ಣಗೊಂಡ ಸುತ್ತುಗಳು.",
    "Skill Area": "ಕೌಶಲ್ಯ ಕ್ಷೇತ್ರ",
    "Current Level": "ಪ್ರಸ್ತುತ ಮಟ್ಟ",
    Accuracy: "ನಿಖರತೆ",
    "Median Time": "ಮಧ್ಯಮ ಸಮಯ",
    Date: "ದಿನಾಂಕ",
    Mode: "ವಿಧಾನ",
    Score: "ಅಂಕ",
    Duration: "ಅವಧಿ",
    "These figures describe game practice only. They are not clinical measurements and cannot diagnose or track dementia.":
      "ಈ ಅಂಕಿಅಂಶಗಳು ಆಟದ ಅಭ್ಯಾಸವನ್ನು ಮಾತ್ರ ವಿವರಿಸುತ್ತವೆ. ಇವು ವೈದ್ಯಕೀಯ ಅಳತೆಗಳಲ್ಲ ಮತ್ತು ಯಾವುದೇ ರೋಗವನ್ನು ಪತ್ತೆಹಚ್ಚುವುದಿಲ್ಲ.",
    "Your highest average so far is in {activity}. Keep exploring all five activities at your own pace.":
      "ಇದುವರೆಗೆ ನಿಮ್ಮ ಅತ್ಯಧಿಕ ಸರಾಸರಿ {activity} ನಲ್ಲಿದೆ. ನಿಮ್ಮದೇ ವೇಗದಲ್ಲಿ ಎಲ್ಲಾ ಐದು ಚಟುವಟಿಕೆಗಳನ್ನು ಆನಂದಿಸುತ್ತಿರಿ.",

    // Settings & About
    "Player & Accessibility Settings": "ಆಟಗಾರ ಮತ್ತು ಪ್ರವೇಶ ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
    "Save Settings": "ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಉಳಿಸಿ",
    "Settings saved.": "ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ಉಳಿಸಲಾಗಿದೆ.",
    "Delete Player Profile": "ಆಟಗಾರರ ಪ್ರೊಫೈಲ್ ಅಳಿಸಿ",
    "Delete player permanently": "ಆಟಗಾರರನ್ನು ಶಾಶ್ವತವಾಗಿ ಅಳಿಸಿ",
    "About MindMitra": "ಮೈಂಡ್‌ಮಿತ್ರ ಬಗ್ಗೆ",
    "MindMitra is an educational cognitive engagement platform. It is not a medical device and does not diagnose or treat medical conditions.":
      "ಮೈಂಡ್‌ಮಿತ್ರ ಒಂದು ಶೈಕ್ಷಣಿಕ ಅರಿವಿನ ಅಭ್ಯಾಸ ವೇದಿಕೆಯಾಗಿದೆ. ಇದು ವೈದ್ಯಕೀಯ ಸಾಧನವಲ್ಲ ಮತ್ತು ಯಾವುದೇ ರೋಗವನ್ನು ಪತ್ತೆಹಚ್ಚುವುದಿಲ್ಲ.",
  },
  हिन्दी: {
    // Brand & Header
    "Cognitive Engagement & Memory Support": "संज्ञानात्मक अभ्यास और स्मृति सहायता",
    "Offline Local Mode": "ऑफ़लाइन स्थानीय मोड",
    "Voice On": "आवाज़ चालू",
    "Voice Off": "आवाज़ बंद",
    Language: "भाषा",
    "Switch player": "खिलाड़ी बदलें",

    // Navigation
    Home: "होम",
    "Play Games": "खेल खेलें",
    "My Progress": "मेरी प्रगति",
    "Caregiver Dashboard": "देखभालकर्ता डैशबोर्ड",
    Settings: "सेटिंग्स",
    About: "जानकारी",

    // Landing & Profile Gate
    "Cognitive Engagement Platform": "संज्ञानात्मक अभ्यास मंच",
    "Welcome to MindMitra": "माइंडमित्र में आपका स्वागत है",
    "Choose your profile or create a new one to begin. Designed for older adults with calm pacing, clear choices, and everyday mental activities.":
      "शुरू करने के लिए अपनी प्रोफ़ाइल चुनें या नई प्रोफ़ाइल बनाएँ। वरिष्ठ नागरिकों के लिए शांत गति और स्पष्ट विकल्पों के साथ तैयार किया गया।",
    "Five Everyday Activities": "पाँच दैनिक गतिविधियाँ",
    "Memory recall, visual attention, number patterns, word connections, and daily planning.":
      "स्मृति, ध्यान, संख्या पैटर्न, शब्द संबंध और दैनिक जीवन की योजना।",
    "English, हिन्दी & ಕನ್ನಡ + Voice": "अंग्रेज़ी, हिन्दी और कन्नड़ + आवाज़",
    "Read questions aloud, answer by voice or touch, and switch languages anytime from the header.":
      "प्रश्नों को सुनें, आवाज़ या स्पर्श से उत्तर दें, और ऊपर से कभी भी भाषा बदलें।",
    "Local-First & Private": "स्थानीय और निजी",
    "No email or sign-up required. Add an optional 4-digit PIN if you want profile privacy.":
      "किसी ईमेल या पंजीकरण की आवश्यकता नहीं है। गोपनीयता के लिए वैकल्पिक 4-अंकीय पिन जोड़ सकते हैं।",
    "Create a player profile": "खिलाड़ी प्रोफ़ाइल बनाएँ",
    "Enter a name and pick an avatar to start playing immediately.":
      "तुरंत खेल शुरू करने के लिए नाम लिखें और अवतार चुनें।",
    Name: "नाम",
    "Optional 4-digit PIN": "वैकल्पिक 4-अंकीय पिन",
    "Leave blank for no PIN": "पिन न चाहिए तो खाली छोड़ें",
    Avatar: "अवतार",
    "Gentle Mode": "सौम्य मोड",
    "Keeps questions calm and caps adaptive difficulty at Balanced":
      "प्रश्नों को सहज रखता है और कठिनाई को संतुलित स्तर तक सीमित करता है",
    "Create profile": "प्रोफ़ाइल बनाएँ",
    "Saving profile...": "प्रोफ़ाइल सहेजी जा रही है...",
    "Choose a player": "खिलाड़ी चुनें",
    Play: "खेलें",
    "Open Games Dashboard": "खेल डैशबोर्ड खोलें",
    "Enter 4-digit PIN": "4-अंकीय पिन दर्ज करें",
    Unlock: "अनलॉक करें",
    Cancel: "रद्द करें",
    "Loading player profiles...": "खिलाड़ी प्रोफ़ाइल लोड हो रही हैं...",

    // Home Dashboard
    Welcome: "स्वागत है",
    "Take your time and enjoy today's gentle cognitive activities at your own pace.":
      "अपना समय लें और आज की शांत मानसिक गतिविधियों का आनंद अपनी गति से लें।",
    "Today's practice": "आज का अभ्यास",
    activities: "गतिविधियाँ",
    "Suggested for you today": "आज आपके लिए सुझाव",
    "Start activity": "गतिविधि शुरू करें",
    "Ready for your first session": "आपके पहले सत्र के लिए तैयार",
    "Your progress summary will appear here after you complete your first activity. Choose any game below to begin.":
      "पहली गतिविधि पूरी करने के बाद आपका प्रगति सारांश यहाँ दिखाई देगा। शुरू करने के लिए नीचे कोई भी खेल चुनें।",
    "Games played": "खेले गए खेल",
    "Average score": "औसत अंक",
    "Best score": "सबसे अच्छा अंक",
    "Game types": "खेलों के प्रकार",
    "Cognitive Activities": "मानसिक गतिविधियाँ",
    "Try an Adaptive Mix Round": "अनुकूलित मिश्रित राउंड आज़माएँ",
    Recommended: "अनुशंसित",
    "Play this game": "यह खेल खेलें",
    "Recent activity": "हाल की गतिविधि",
    "View full history": "पूरा इतिहास देखें",

    // Games metadata
    "Sequence Safari": "सीक्वेंस सफारी",
    "Focus Finder": "फ़ोकस फ़ाइंडर",
    "Number Navigator": "संख्या नेविगेटर",
    "Word Connections": "शब्द संबंध",
    "Daily Life Planner": "दैनिक जीवन योजनाकार",
    Memory: "स्मृति",
    Attention: "ध्यान",
    Reasoning: "तर्क",
    Language_Domain: "भाषा",
    Planning: "योजना",

    // Play & Configuration
    "Choose an Activity": "एक गतिविधि चुनें",
    "Adaptive mode adjusts gently to your own pace and response history.":
      "अनुकूलित मोड आपकी गति और उत्तरों के इतिहास के अनुसार धीरे-धीरे समायोजित होता है।",
    Activity: "गतिविधि",
    "Play Mode": "खेल का तरीका",
    "Relaxed Practice": "आरामदायक अभ्यास",
    "Timed Challenge": "समयबद्ध चुनौती",
    "Adaptive Practice": "अनुकूलित अभ्यास",
    "Memory Study & Recall": "स्मृति अध्ययन और स्मरण",
    Difficulty: "कठिनाई",
    Easy: "आसान",
    Medium: "मध्यम",
    Hard: "कठिन",
    Adaptive: "अनुकूलित",
    Questions: "प्रश्न",
    "Start game": "खेल शुरू करें",
    "Read question": "प्रश्न पढ़ें",
    "Record spoken answer": "बोला गया उत्तर रिकॉर्ड करें",
    "Gentle Hint": "हल्का संकेत",
    "Choose one answer": "एक उत्तर चुनें",
    "Submit answer": "उत्तर जमा करें",
    "Next question": "अगला प्रश्न",
    Pause: "रोकें",
    Resume: "फिर शुरू करें",
    "Save & Exit": "सहेजें और बाहर निकलें",
    "Correct answer!": "सही उत्तर!",
    "Game paused.": "खेल रुका हुआ है।",
    "Round results": "राउंड के परिणाम",
    "Final score": "अंतिम अंक",
    "Play again": "फिर खेलें",
    "Hide display — ask me the question": "प्रदर्शन छिपाएँ — मुझसे प्रश्न पूछें",
    "Memory Challenge · Study the Display": "स्मृति चुनौती · प्रदर्शन ध्यान से देखें",

    // Progress & Caregiver
    "Personal Practice Record": "व्यक्तिगत अभ्यास रिकॉर्ड",
    "No completed sessions yet": "अभी तक कोई सत्र पूरा नहीं हुआ",
    "Sessions completed": "पूर्ण सत्र",
    "Answer accuracy": "उत्तर सटीकता",
    "Practice time": "अभ्यास समय",
    "Score Journey": "अंक यात्रा",
    "Activity Mix": "गतिविधि मिश्रण",
    "Skill-by-Skill Adaptive Snapshot": "कौशल के अनुसार अनुकूलित झलक",
    "Not started": "शुरू नहीं हुआ",
    "Recent Sessions": "हाल के सत्र",
    "Download CSV report": "CSV रिपोर्ट डाउनलोड करें",
    "Caregiver Overview": "देखभालकर्ता सारांश",
    "Download caregiver report (CSV)": "देखभालकर्ता रिपोर्ट (CSV) डाउनलोड करें",

    // Game Descriptions & Domains
    "Remember the order of numbers, letters and everyday items.":
      "संख्याओं, अक्षरों और रोज़मर्रा की चीज़ों का क्रम याद रखें।",
    "Notice details, scan carefully and find the target.":
      "विवरण पर ध्यान दें, ध्यान से देखें और लक्ष्य को खोजें।",
    "Discover number patterns and solve gentle logic challenges.":
      "संख्या पैटर्न खोजें और सरल तर्क चुनौतियों को हल करें।",
    "Build word associations, identify meanings and spot categories.":
      "शब्दों के संबंध जोड़ें, अर्थ पहचानें और श्रेणियाँ खोजें।",
    "Use everyday reasoning to organise steps and make practical choices.":
      "कदमों को व्यवस्थित करने और व्यावहारिक निर्णय लेने के लिए दैनिक तर्क का उपयोग करें।",

    // Extra Landing, Dashboard & Gameplay Phrases
    "Your personal world of cognitive games and memory practice.":
      "मानसिक खेलों और स्मृति अभ्यास की आपकी व्यक्तिगत दुनिया।",
    "I'm here to play": "मैं खेलने आया हूँ",
    "Enjoy memory games, discover new challenges, and build your own practice journey.":
      "स्मृति खेलों का आनंद लें, नई चुनौतियाँ खोजें और अपनी अभ्यास यात्रा बनाएँ।",
    "I'm a caregiver": "मैं देखभालकर्ता हूँ",
    "Connect with the people you support and follow their cognitive-game activity and progress.":
      "जिनकी आप देखभाल करते हैं उनसे जुड़ें और उनकी खेल गतिविधि व प्रगति देखें।",
    "Create a player account": "खिलाड़ी खाता बनाएँ",
    "Sign in as a player": "खिलाड़ी के रूप में साइन इन करें",
    "Create a caregiver account": "देखभालकर्ता खाता बनाएँ",
    "Sign in as a caregiver": "देखभालकर्ता के रूप में साइन इन करें",
    "Sign Out": "साइन आउट",
    "Player World": "खिलाड़ी दुनिया",
    "Caregiver Portal": "देखभालकर्ता पोर्टल",
    "Your Name": "आपका नाम",
    "4-Digit PIN": "4-अंकीय पिन",
    "Choose Your Pixel Avatar": "अपना पिक्सेल अवतार चुनें",
    "Stay signed in on this device": "इस डिवाइस पर साइन इन रहें",
    "Create Account": "खाता बनाएँ",
    "Sign In": "साइन इन",
    Back: "वापस",
    Show: "दिखाएँ",
    Hide: "छिपाएँ",
    "Adaptive Mix (Balanced variety)": "अनुकूलित मिश्रण (संतुलित विविधता)",
    "Gentle Mode (Caps at Balanced)": "सौम्य मोड (संतुलित स्तर तक सीमित)",
    "Preparing your activity...": "आपकी गतिविधि तैयार की जा रही है...",
    Level: "स्तर",
    "Take a break whenever you need. Your progress is safe.":
      "जब चाहें आराम करें। आपकी प्रगति सुरक्षित है।",
    "Checking...": "जाँच हो रही है...",
    "Time's up for this question": "इस प्रश्न का समय समाप्त हो गया",
    "No worries — your unanswered question was skipped without penalty.":
      "कोई बात नहीं — बिना उत्तर वाला प्रश्न बिना किसी कटौती के आगे बढ़ाया गया।",
    "See Round Results": "राउंड के परिणाम देखें",
    "Good try": "अच्छा प्रयास",
    "Well done for taking time to practise today. Your results have been saved.":
      "आज अभ्यास के लिए समय निकालने के लिए शाबाश। आपके परिणाम सहेज लिए गए हैं।",
    "Questions answered": "उत्तर दिए गए प्रश्न",
    "Time taken": "लिया गया समय",
    "Tip: Read each choice carefully and rule out any option that clearly does not fit.":
      "सुझाव: प्रत्येक विकल्प को ध्यान से पढ़ें और जो विकल्प बिल्कुल फिट न बैठे उसे हटा दें।",
    "Play Today's Activity": "आज की गतिविधि खेलें",
    "Explore all five cognitive activities. Pick a specific skill or let Adaptive Mix choose for you.":
      "सभी पाँच मानसिक गतिविधियाँ देखें। कोई एक कौशल चुनें या अनुकूलित मिश्रण आज़माएँ।",
    "Caregiver Suggestions": "देखभालकर्ता के सुझाव",
    "Your Progress": "आपकी प्रगति",
    Continue: "जारी रखें",
    Open: "खोलें",
    "Very Gentle": "बहुत आसान",
    Balanced: "संतुलित",
    Challenging: "चुनौतीपूर्ण",
    Advanced: "उन्नत",
    "Short-Term Memory": "अल्पकालिक स्मृति",
    "Visual Attention": "दृश्य ध्यान",
    "Numerical Reasoning": "संख्यात्मक तर्क",
    "Language & Word Association": "भाषा और शब्द संबंध",
    "Everyday Planning": "दैनिक योजना",
    "This activity exercises a skill you haven't practised as much recently.":
      "यह गतिविधि उस कौशल का अभ्यास कराती है जिसका आपने हाल में कम अभ्यास किया है।",
    "Your recent answers suggest extra calm practice here will help.":
      "आपके हाल के उत्तरों से लगता है कि यहाँ थोड़ा और शांत अभ्यास मददगार होगा।",
    "You're doing steadily well — this offers a fresh challenge.":
      "आप लगातार अच्छा कर रहे हैं — यह आपको एक नया हल्का चैलेंज देता है।",
    "Great consistency — let's enjoy a different activity for variety.":
      "शानदार निरंतरता — विविधता के लिए आइए एक अलग गतिविधि का आनंद लें।",
    "This revisits a topic you practised earlier to keep it fresh.":
      "यह पहले अभ्यास किए गए विषय को ताज़ा रखने के लिए दोहराता है।",
    "A clear, encouraging picture of your practice journey — one session at a time.":
      "आपकी अभ्यास यात्रा की एक स्पष्ट और उत्साहवर्धक तस्वीर — एक-एक सत्र के साथ।",
    "Your progress insights and skill levels will appear here after your first completed activity.":
      "पहली गतिविधि पूरी करने के बाद आपके प्रगति विवरण और कौशल स्तर यहाँ दिखाई देंगे।",
    "Preferred Language": "पसंदीदा भाषा",
    "Keeps adaptive difficulty capped at Balanced (level 3 of 5).":
      "अनुकूलित कठिनाई को संतुलित स्तर (5 में से 3) तक सीमित रखता है।",
    "Read Answer Feedback Aloud": "उत्तर की व्याख्या ज़ोर से पढ़ें",
    "Automatically speaks explanations after you submit an answer.":
      "उत्तर जमा करने के बाद व्याख्या अपने आप बोलकर सुनाता है।",
    "Voice Speaking Speed": "बोलने की गति",
    "Caregiver Access": "देखभालकर्ता पहुँच",
    "Generate a one-time 6-digit pairing code to share with a trusted caregiver. They can view your progress summaries without changing your account.":
      "किसी विश्वसनीय देखभालकर्ता के साथ साझा करने के लिए एक बार उपयोग होने वाला 6-अंकीय कोड बनाएँ। वे आपके खाते को बदले बिना आपकी प्रगति देख सकते हैं।",
    "Link a caregiver (Generate 6-digit code)": "देखभालकर्ता जोड़ें (6-अंकीय कोड बनाएँ)",
    "Share this code with a caregiver you trust to connect your accounts.":
      "अपने खाते जोड़ने के लिए यह कोड अपने विश्वसनीय देखभालकर्ता को दें।",
    "Single-use · expires in 15 minutes": "एक बार उपयोग · 15 मिनट में समाप्त",
    "Connected Caregivers": "जुड़े हुए देखभालकर्ता",
    "Revoke access": "पहुँच हटाएँ",
    "How Activities & Modes Work": "गतिविधियाँ और मोड कैसे काम करते हैं",
    "Privacy & Wellbeing": "गोपनीयता और कल्याण",
    "MindMitra is a calm, accessible cognitive engagement platform featuring five activities: Sequence Safari, Focus Finder, Number Navigator, Word Connections, and Daily Life Planner.":
      "माइंडमित्र एक शांत, सुलभ संज्ञानात्मक अभ्यास मंच है जिसमें पाँच गतिविधियाँ हैं: सीक्वेंस सफारी, फ़ोकस फ़ाइंडर, संख्या नेविगेटर, शब्द संबंध और दैनिक जीवन योजनाकार।",
    "Its adaptive engine adjusts question difficulty and topic variety gently to your own pace using your practice history, without harsh timers or clinical scoring.":
      "इसका अनुकूलित इंजन आपके अभ्यास इतिहास के आधार पर कठिनाई और विषय विविधता को आपकी गति के अनुसार धीरे-धीरे समायोजित करता है।",
    "You can choose Adaptive Practice (automatically tailored to your recent answers), Relaxed Practice (no timer), Timed Challenge (15s / 10s / 5s per-question countdowns with pause and resume), or Memory Study & Recall.":
      "आप अनुकूलित अभ्यास, आरामदायक अभ्यास (बिना टाइमर), समयबद्ध चुनौती (प्रति प्रश्न 15s / 10s / 5s), या स्मृति अध्ययन और स्मरण चुन सकते हैं।",
    "Time's up — Unanswered (0 points)": "समय समाप्त — अनुत्तरित (0 अंक)",
    "Listening... Tap to stop": "सुन रहा है... रोकने के लिए टैप करें",
    "Listening... say A, B, C, D, or the answer.": "सुन रहा है... A, B, C, D या उत्तर बोलें।",
    "Voice recognition is not supported in this browser. Please tap an option or use keys A–D.":
      "इस ब्राउज़र में आवाज़ पहचान समर्थित नहीं है। कृपया विकल्प चुनें या A–D कुंजियों का उपयोग करें।",
    Player: "खिलाड़ी",
    Caregiver: "देखभालकर्ता",
    "Please wait...": "कृपया प्रतीक्षा करें...",
    "Create Player Account": "खिलाड़ी खाता बनाएँ",
    "Sign In as Player": "खिलाड़ी के रूप में साइन इन करें",
    "Create Caregiver Account": "देखभालकर्ता खाता बनाएँ",
    "Sign In as Caregiver": "देखभालकर्ता के रूप में साइन इन करें",
    "4 digits (e.g. 1234)": "4 अंक (जैसे 1234)",
    "Please enter your name.": "कृपया अपना नाम दर्ज करें।",
    "Please enter a 4-digit PIN (numbers only).": "कृपया 4-अंकीय पिन दर्ज करें (केवल अंक)।",
    "Your latest sessions in the order played.": "आपके खेले गए क्रम में हाल के सत्र।",
    "Sessions completed in each activity.": "प्रत्येक गतिविधि में पूरे किए गए सत्र।",
    "Skill Area": "कौशल क्षेत्र",
    "Current Level": "वर्तमान स्तर",
    Accuracy: "सटीकता",
    "Median Time": "औसत समय",
    Date: "दिनांक",
    Mode: "मोड",
    Score: "अंक",
    Duration: "अवधि",
    "These figures describe game practice only. They are not clinical measurements and cannot diagnose or track dementia.":
      "ये आँकड़े केवल खेल अभ्यास को दर्शाते हैं। ये चिकित्सीय माप नहीं हैं और किसी बीमारी का निदान नहीं करते।",
    "Your highest average so far is in {activity}. Keep exploring all five activities at your own pace.":
      "अब तक आपका सबसे अच्छा औसत {activity} में रहा है। अपनी गति से सभी पाँच गतिविधियों का अभ्यास जारी रखें।",

    // Settings & About
    "Player & Accessibility Settings": "खिलाड़ी और सुगम्यता सेटिंग्स",
    "Save Settings": "सेटिंग्स सहेजें",
    "Settings saved.": "सेटिंग्स सहेजी गईं।",
    "Delete Player Profile": "खिलाड़ी प्रोफ़ाइल हटाएँ",
    "Delete player permanently": "खिलाड़ी को स्थायी रूप से हटाएँ",
    "About MindMitra": "माइंडमित्र के बारे में",
    "MindMitra is an educational cognitive engagement platform. It is not a medical device and does not diagnose or treat medical conditions.":
      "माइंडमित्र एक शैक्षिक संज्ञानात्मक अभ्यास मंच है। यह कोई चिकित्सा उपकरण नहीं है और किसी बीमारी का निदान नहीं करता।",
  },
};

export function tr(language: Language, key: string): string {
  return TRANSLATIONS[language]?.[key] || key;
}
