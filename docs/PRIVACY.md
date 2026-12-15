# MindMitra — Privacy, Security & Ethical Use

- **Household Isolation**: Every profile, session, answer event, recommendation, and CSV export is strictly scoped by `household_id` derived from a signed HS256 JWT (`MINDMITRA_JWT_SECRET`).
- **Password & PIN Hashing**: Caregiver passwords and optional 4-digit player PINs are hashed with PBKDF2-HMAC-SHA256 and per-record random salts. Hashes are never returned to the client.
- **Voice Privacy**: Speech synthesis and recognition use browser-native Web Speech APIs; no audio recordings are stored on the server.
- **Deletion**: Players can permanently delete their profile and all associated `sessions`, `answer_events`, and `skill_states` via cascading delete.
- **Non-Clinical Disclaimer**: MindMitra is an educational cognitive engagement platform. It is not a medical device and does not diagnose, treat, or monitor dementia or any neurological condition.
