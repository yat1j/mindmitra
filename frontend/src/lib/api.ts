import { getInstallationId } from "./localStore";
import type {
  AccountRole,
  AdaptiveRecommendation,
  AnswerSubmitResult,
  AssignedActivity,
  AuthResponse,
  CaregiverOverview,
  GameInfo,
  Household,
  Language,
  LinkedCaregiver,
  LinkedPlayer,
  PairingCode,
  PlayMode,
  Profile,
  ProgressData,
  SessionData,
} from "../types/api";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");
const TOKEN_KEY = "mindmitra_auth_token";

export function getAuthToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null, persistent = true): void {
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(TOKEN_KEY);
  if (token) {
    if (persistent) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      sessionStorage.setItem(TOKEN_KEY, token);
    }
  }
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-Installation-Id": getInstallationId(),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((init?.headers as Record<string, string>) || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body && typeof body.detail === "string") {
        detail = body.detail;
      }
    } catch {
      // ignore json parse error
    }
    throw new ApiError(res.status, detail);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

async function downloadText(path: string, filename: string): Promise<void> {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new ApiError(res.status, "Could not export report.");
  }
  const text = await res.text();
  const blob = new Blob([text], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const api = {
  health: () =>
    request<{
      status: string;
      database_connected: boolean;
      ml_mode: string;
      model_version: string;
      question_count: number;
    }>("/api/health"),

  register: (payload: {
    display_name: string;
    pin: string;
    household_name: string;
    role?: AccountRole;
    stay_signed_in?: boolean;
    avatar?: string;
  }) =>
    request<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  login: (payload: {
    display_name: string;
    pin: string;
    expected_role?: AccountRole;
    stay_signed_in?: boolean;
  }) =>
    request<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getMe: () => request<AuthResponse>("/api/auth/me"),

  logout: () => request<void>("/api/auth/logout", { method: "POST" }),

  getHousehold: () => request<Household>("/api/household"),

  listProfiles: (query = "", limit = 24) =>
    request<Profile[]>(
      `/api/profiles?q=${encodeURIComponent(query)}&limit=${limit}`
    ),

  createProfile: (payload: {
    id?: string;
    name: string;
    avatar: string;
    pin?: string;
    gentle_mode: boolean;
    preferred_language: Language;
  }) =>
    request<Profile>("/api/profiles", {
      method: "POST",
      body: JSON.stringify({ pin: "", ...payload }),
    }),

  unlockProfile: (profileId: string, pin: string) =>
    request<{ unlocked: boolean; profile: Profile }>(`/api/profiles/${profileId}/unlock`, {
      method: "POST",
      body: JSON.stringify({ pin }),
    }),

  updateProfile: (
    profileId: string,
    payload: { gentle_mode?: boolean; preferred_language?: Language; pin?: string }
  ) =>
    request<Profile>(`/api/profiles/${profileId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteProfile: (profileId: string, pin: string) =>
    request<void>(`/api/profiles/${profileId}`, {
      method: "DELETE",
      body: JSON.stringify({ pin }),
    }),

  listGames: () => request<GameInfo[]>("/api/games"),

  getProgress: (profileId: string) =>
    request<ProgressData>(`/api/profiles/${profileId}/progress`),

  exportProfileCsv: (profileId: string) =>
    downloadText(`/api/profiles/${profileId}/export`, "mindmitra_progress_report.csv"),

  getRecommendations: (profileId: string) =>
    request<AdaptiveRecommendation>(`/api/profiles/${profileId}/recommendations`),

  createSession: (payload: {
    profile_id: string;
    game: string;
    mode: PlayMode;
    language: Language;
    difficulty: "Adaptive" | "Easy" | "Medium" | "Hard";
    manual_difficulty_level?: number | null;
    gentle_mode?: boolean;
    total_questions?: number;
    timed_mode?: boolean;
    round_seconds?: number;
  }) =>
    request<SessionData>("/api/sessions", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getSession: (sessionId: string, language?: Language) =>
    request<SessionData>(
      `/api/sessions/${sessionId}${language ? `?language=${encodeURIComponent(language)}` : ""}`
    ),

  submitAnswer: (
    sessionId: string,
    payload: {
      event_id: string;
      question_id: string;
      selected_index: number;
      response_time_ms: number;
      hints_used: number;
      attempt_count: number;
      paused_or_unfocused: boolean;
      language?: Language;
    }
  ) =>
    request<AnswerSubmitResult>(`/api/sessions/${sessionId}/answers`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  nextQuestion: (sessionId: string, language?: Language) =>
    request<SessionData>(
      `/api/sessions/${sessionId}/next-question${language ? `?language=${encodeURIComponent(language)}` : ""}`,
      { method: "POST" }
    ),

  pauseSession: (sessionId: string) =>
    request<SessionData>(`/api/sessions/${sessionId}/pause`, { method: "POST" }),

  resumeSession: (sessionId: string) =>
    request<SessionData>(`/api/sessions/${sessionId}/resume`, { method: "POST" }),

  timeoutQuestion: (sessionId: string, questionId: string, phase: "study" | "answer" = "answer") =>
    request<SessionData>(`/api/sessions/${sessionId}/timeout`, {
      method: "POST",
      body: JSON.stringify({ question_id: questionId, phase }),
    }),

  generatePairingCode: (profileId: string) =>
    request<PairingCode>(`/api/player/${profileId}/pairing-code`, { method: "POST" }),

  listPlayerCaregivers: (profileId: string) =>
    request<LinkedCaregiver[]>(`/api/player/${profileId}/caregivers`),

  revokeCaregiver: (profileId: string, caregiverId: string) =>
    request<void>(`/api/player/${profileId}/caregivers/${caregiverId}`, { method: "DELETE" }),

  pairWithCode: (code: string) =>
    request<Profile>("/api/caregiver/pair", {
      method: "POST",
      body: JSON.stringify({ code }),
    }),

  unlinkPlayer: (profileId: string) =>
    request<void>(`/api/caregiver/players/${profileId}`, { method: "DELETE" }),

  finishSession: (sessionId: string, durationSeconds: number, timedOut = false) =>
    request<SessionData>(`/api/sessions/${sessionId}/complete`, {
      method: "POST",
      body: JSON.stringify({ duration_seconds: durationSeconds, timed_out: timedOut }),
    }),

  abandonSession: (sessionId: string) =>
    request<SessionData>(`/api/sessions/${sessionId}/abandon`, { method: "POST" }),

  getCaregiverOverview: () => request<CaregiverOverview>("/api/household/caregiver-summary"),

  exportCaregiverCsv: () =>
    downloadText("/api/household/caregiver-export", "mindmitra_caregiver_report.csv"),

  getProfileAssignments: (profileId: string) =>
    request<AssignedActivity[]>(`/api/profiles/${profileId}/assignments`),

  linkPlayerToCaregiver: (profileName: string, pin: string) =>
    request<Profile>("/api/caregiver/link-player", {
      method: "POST",
      body: JSON.stringify({ profile_name: profileName, pin }),
    }),

  getLinkedPlayers: () => request<LinkedPlayer[]>("/api/caregiver/linked-players"),

  createAssignment: (payload: {
    profile_id: string;
    game: string;
    frequency: "daily" | "weekly";
    target_count: number;
    note: string;
  }) =>
    request<AssignedActivity>("/api/caregiver/assignments", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  deleteAssignment: (assignmentId: string) =>
    request<void>(`/api/caregiver/assignments/${assignmentId}`, { method: "DELETE" }),

  askAssistant: (question: string, language: Language) =>
    request<{ answer: string; source: "groq" | "fallback" }>("/api/assistant/ask", {
      method: "POST",
      body: JSON.stringify({ question, language }),
    }),
};
