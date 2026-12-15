export type Language = "English" | "ಕನ್ನಡ" | "हिन्दी";
export type PlayMode = "relaxed" | "timed" | "adaptive" | "study_recall";
export type AccountRole = "player" | "caregiver";

export interface Caregiver {
  id: string;
  email: string;
  display_name: string;
  role: AccountRole;
  household_id: string;
}

export interface Household {
  id: string;
  name: string;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  caregiver: Caregiver;
  household: Household;
  profile: Profile | null;
}

export interface PairingCode {
  code: string;
  expires_at: string;
}

export interface LinkedCaregiver {
  id: string;
  display_name: string;
  email: string;
}

export interface Profile {
  id: string;
  household_id: string;
  name: string;
  avatar: string;
  has_pin: boolean;
  gentle_mode: boolean;
  preferred_language: Language;
  created_at: string;
}

export interface GameInfo {
  id: string;
  name: string;
  icon: string;
  domain: string;
  skill: string;
  description: string;
  question_count: number;
  supports_study_recall: boolean;
}

export interface QuestionClient {
  id: string;
  game: string;
  question_type: string;
  category: string;
  skill: string;
  language: string;
  difficulty: number;
  study_prompt: string | null;
  prompt: string;
  options: string[];
  selection_reason: string;
  selection_explanation: string;
  model_version: string;
  predicted_success_prob: number | null;
  hint_available: boolean;
  hint_text?: string;
  hint_eliminated_index?: number | null;
}

export interface SessionData {
  id: string;
  household_id: string;
  profile_id: string;
  game: string;
  mode: PlayMode;
  language: string;
  requested_difficulty: "Adaptive" | "Easy" | "Medium" | "Hard";
  manual_difficulty_level: number | null;
  gentle_mode: boolean;
  total_questions: number;
  timed_mode: boolean;
  round_seconds: number;
  remaining_seconds: number;
  question_time_sec: number;
  study_time_sec: number;
  status: "active" | "paused" | "completed" | "abandoned";
  started_at: string;
  completed_at: string | null;
  duration_seconds: number;
  correct_count: number;
  answered_count: number;
  score_percent: number;
  current_question: QuestionClient | null;
}

export interface AnswerSubmitResult {
  event_id: string;
  already_recorded: boolean;
  is_correct: boolean;
  correct_index: number;
  correct_option: string;
  explanation: string;
  session_completed: boolean;
  answered_count: number;
  total_questions: number;
  correct_count: number;
  score_percent: number;
  updated_skill: string;
  updated_difficulty: number;
  updated_success_prob: number;
}

export interface SkillProgress {
  skill: string;
  label: string;
  current_difficulty: number;
  estimated_success_prob: number;
  attempts: number;
  correct_count: number;
  accuracy_percent: number;
  median_response_time_ms: number | null;
}

export interface SessionSummary {
  id: string;
  date: string;
  game: string;
  mode: string;
  language: string;
  score: number;
  correct: number;
  total: number;
  difficulty: string;
  duration: number;
}

export interface ProgressData {
  profile: Profile;
  sessions_completed: number;
  average_score: number;
  best_score: number;
  answer_accuracy: number;
  practice_minutes: number;
  today_activities: number;
  daily_goal: number;
  game_types_played: number;
  skills: SkillProgress[];
  recent_sessions: SessionSummary[];
  activity_mix: Record<string, number>;
  strongest_activity: string | null;
}

export interface AdaptiveRecommendation {
  recommended_game: string;
  recommended_difficulty: number;
  difficulty_label: string;
  reason_code: string;
  message: string;
  ml_mode: string;
  model_version: string;
  skill_focus: string;
}

export interface CaregiverOverview {
  household_name: string;
  sessions_recorded: number;
  profiles_included: number;
  average_score: number;
  practice_minutes: number;
  activity_mix: Record<string, number>;
  average_score_by_activity: dict_or_record;
  player_summaries: Array<{
    player: string;
    avatar: string;
    sessions: number;
    average_score: number;
    correct_answers: number;
    practice_minutes: number;
  }>;
  recent_records: Array<{
    player: string;
    date: string;
    game: string;
    mode: string;
    language: string;
    score: number;
    correct: number;
    total: number;
    difficulty: string;
    duration: number;
  }>;
  privacy_note: string;
}

export interface AssignedActivity {
  id: string;
  caregiver_id: string;
  profile_id: string;
  game: string;
  frequency: "daily" | "weekly";
  target_count: number;
  note: string;
  active: boolean;
  created_at: string;
}

export interface LinkedPlayer {
  profile: Profile;
  sessions_completed: number;
  average_score: number;
  practice_minutes: number;
  assignments: AssignedActivity[];
  recent_sessions: SessionSummary[];
}

type dict_or_record = Record<string, number>;
