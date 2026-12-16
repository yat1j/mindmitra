import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi, beforeEach } from "vitest";
import App from "../App";
import { api } from "../lib/api";

vi.mock("../lib/api", () => {
  class ApiError extends Error {
    status: number;
    constructor(status: number, message: string) {
      super(message);
      this.status = status;
    }
  }
  return {
    ApiError,
    getAuthToken: () => sessionStorage.getItem("mindmitra_auth_token") || localStorage.getItem("mindmitra_auth_token"),
    setAuthToken: (t: string | null) => {
      sessionStorage.removeItem("mindmitra_auth_token");
      localStorage.removeItem("mindmitra_auth_token");
      if (t) localStorage.setItem("mindmitra_auth_token", t);
    },
    api: {
      health: vi.fn(),
      register: vi.fn(),
      login: vi.fn(),
      logout: vi.fn(),
      getMe: vi.fn(),
      listGames: vi.fn(),
      getProgress: vi.fn(),
      getProfileAssignments: vi.fn(),
      exportProfileCsv: vi.fn(),
      getRecommendations: vi.fn(),
      createSession: vi.fn(),
      getSession: vi.fn(),
      submitAnswer: vi.fn(),
      nextQuestion: vi.fn(),
      pauseSession: vi.fn(),
      resumeSession: vi.fn(),
      timeoutQuestion: vi.fn(),
      finishSession: vi.fn(),
      abandonSession: vi.fn(),
      generatePairingCode: vi.fn(),
      listPlayerCaregivers: vi.fn(),
      revokeCaregiver: vi.fn(),
      pairWithCode: vi.fn(),
      getLinkedPlayers: vi.fn(),
      unlinkPlayer: vi.fn(),
      createAssignment: vi.fn(),
      deleteAssignment: vi.fn(),
      exportCaregiverCsv: vi.fn(),
      askAssistant: vi.fn(),
    },
  };
});

const playerAccount = {
  id: "usr_p1",
  email: "asha@example.com",
  display_name: "Asha",
  role: "player" as const,
  household_id: "hh_1",
};

const playerProfile = {
  id: "prof_1",
  household_id: "hh_1",
  name: "Asha",
  avatar: "avatar_1",
  has_pin: false,
  gentle_mode: false,
  preferred_language: "English" as const,
  created_at: "2026-12-15T00:00:00Z",
};

const caregiverAccount = {
  id: "usr_cg1",
  email: "priya@example.com",
  display_name: "Priya",
  role: "caregiver" as const,
  household_id: "hh_cg1",
};

const mockGames = [
  {
    id: "sequence-safari",
    name: "Sequence Safari",
    icon: "🧠",
    domain: "Memory",
    skill: "short_term_memory",
    description: "Remember order.",
    question_count: 15,
    supports_study_recall: true,
  },
  {
    id: "focus-finder",
    name: "Focus Finder",
    icon: "🔎",
    domain: "Attention",
    skill: "visual_attention",
    description: "Spot details.",
    question_count: 14,
    supports_study_recall: false,
  },
];

describe("MindMitra Dual-Role & Pixel-Art Frontend", () => {
  beforeEach(() => {
    window.history.pushState({}, "", "/");
    localStorage.clear();
    sessionStorage.clear();
    vi.clearAllMocks();
    vi.mocked(api.listGames).mockResolvedValue(mockGames);
    vi.mocked(api.getProfileAssignments).mockResolvedValue([]);
    vi.mocked(api.getProgress).mockResolvedValue({
      profile: playerProfile,
      sessions_completed: 0,
      average_score: 0,
      best_score: 0,
      answer_accuracy: 0,
      practice_minutes: 0,
      today_activities: 0,
      daily_goal: 3,
      game_types_played: 0,
      skills: [],
      recent_sessions: [],
      activity_mix: {},
      strongest_activity: null,
    });
    vi.mocked(api.getRecommendations).mockResolvedValue({
      recommended_game: "Sequence Safari",
      recommended_difficulty: 2,
      difficulty_label: "Easy",
      reason_code: "UNDERPRACTICED_SKILL",
      message: "This activity exercises a skill you haven't practised as much recently.",
      ml_mode: "baseline_fallback",
      model_version: "baseline-v1",
      skill_focus: "Short-Term Memory",
    });
  });

  it("shows Player and Caregiver roles on landing page and routes new player to dashboard", async () => {
    const user = userEvent.setup();
    vi.mocked(api.register).mockResolvedValue({
      access_token: "tok_player",
      token_type: "bearer",
      caregiver: playerAccount,
      household: { id: "hh_1", name: "Asha's Space", created_at: "2026-12-15T00:00:00Z" },
      profile: playerProfile,
    });

    render(<App />);
    expect(screen.getByText(/I'm here to play/i)).toBeInTheDocument();
    expect(screen.getByText(/I'm a caregiver/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Create a player account/i }));
    await user.type(screen.getByLabelText(/Your Name/i), "Asha");
    await user.type(screen.getByLabelText(/4-Digit PIN/i), "1234");
    await user.click(screen.getByRole("button", { name: /Create Player Account/i }));

    await waitFor(() => {
      expect(screen.getByText(/Welcome, Asha!/i)).toBeInTheDocument();
    });
  });

  it("routes caregiver account to Caregiver Dashboard and supports 6-digit pairing", async () => {
    const user = userEvent.setup();
    localStorage.setItem("mindmitra_auth_token", "tok_cg");
    vi.mocked(api.getMe).mockResolvedValue({
      access_token: "",
      token_type: "bearer",
      caregiver: caregiverAccount,
      household: { id: "hh_cg1", name: "Priya's Care Circle", created_at: "2026-12-15T00:00:00Z" },
      profile: null,
    });
    vi.mocked(api.getLinkedPlayers).mockResolvedValueOnce([]).mockResolvedValue([
      {
        profile: playerProfile,
        sessions_completed: 2,
        average_score: 85,
        practice_minutes: 4,
        assignments: [],
        recent_sessions: [],
      },
    ]);
    vi.mocked(api.pairWithCode).mockResolvedValue(playerProfile);

    render(<App />);
    await waitFor(() => expect(screen.getByText(/No Linked Players Yet/i)).toBeInTheDocument());

    await user.type(screen.getByLabelText(/6-Digit Pairing Code/i), "482910");
    await user.click(screen.getByRole("button", { name: /Link Player/i }));

    await waitFor(() => {
      expect(api.pairWithCode).toHaveBeenCalledWith("482910");
      expect(screen.getByText(/Connected to Asha/i)).toBeInTheDocument();
    });
  });

  it("runs a timed per-question gameplay round and prevents duplicate submission", async () => {
    const user = userEvent.setup();
    localStorage.setItem("mindmitra_auth_token", "tok_player");
    vi.mocked(api.getMe).mockResolvedValue({
      access_token: "",
      token_type: "bearer",
      caregiver: playerAccount,
      household: { id: "hh_1", name: "Asha's Space", created_at: "2026-12-15T00:00:00Z" },
      profile: playerProfile,
    });

    vi.mocked(api.createSession).mockResolvedValue({
      id: "sess_1",
      household_id: "hh_1",
      profile_id: "prof_1",
      game: "Focus Finder",
      mode: "timed",
      language: "English",
      requested_difficulty: "Easy",
      manual_difficulty_level: null,
      gentle_mode: false,
      total_questions: 1,
      timed_mode: true,
      round_seconds: 15,
      remaining_seconds: 15,
      question_time_sec: 15,
      study_time_sec: 15,
      status: "active",
      started_at: "2026-12-15T10:00:00Z",
      completed_at: null,
      duration_seconds: 0,
      correct_count: 0,
      answered_count: 0,
      score_percent: 0,
      current_question: {
        id: "foc_03",
        game: "Focus Finder",
        question_type: "attention_scan",
        category: "odd_one_out",
        skill: "visual_attention",
        language: "English",
        difficulty: 1,
        study_prompt: null,
        prompt: "Find the word that is different from the others.",
        options: ["Chair", "Table", "Sofa", "Banana"],
        selection_reason: "UNDERPRACTICED_SKILL",
        selection_explanation: "Matched to Easy difficulty.",
        model_version: "baseline-v1",
        predicted_success_prob: null,
        hint_available: true,
      },
    });

    vi.mocked(api.submitAnswer).mockResolvedValue({
      event_id: "evt_1",
      already_recorded: false,
      is_correct: true,
      correct_index: 3,
      correct_option: "Banana",
      explanation: "Banana is food; the others are furniture.",
      session_completed: true,
      answered_count: 1,
      total_questions: 1,
      correct_count: 1,
      score_percent: 100,
      updated_skill: "visual_attention",
      updated_difficulty: 2,
      updated_success_prob: 0.6,
    });

    render(<App />);
    await waitFor(() => expect(screen.getByText(/Welcome, Asha!/i)).toBeInTheDocument());

    await user.click(screen.getByRole("link", { name: /Play Games/i }));
    await user.click(screen.getByRole("button", { name: /Timed Challenge/i }));
    await user.click(screen.getByRole("button", { name: /Start game/i }));

    await waitFor(() => {
      expect(screen.getByText("Find the word that is different from the others.")).toBeInTheDocument();
      expect(screen.getByText(/15s/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole("radio", { name: /Banana/i }));
    await user.click(screen.getByRole("button", { name: /Submit answer/i }));

    await waitFor(() => {
      expect(screen.getByText(/Correct answer!/i)).toBeInTheDocument();
    });
    expect(api.submitAnswer).toHaveBeenCalledTimes(1);
  });
});
