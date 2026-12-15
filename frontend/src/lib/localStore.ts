import type { CaregiverOverview, Language, Profile, ProgressData, SessionSummary } from "../types/api";

const INSTALL_ID_KEY = "mindmitra_installation_id";
const LS_PROFILES_KEY = "mindmitra_local_profiles";
const LS_SESSIONS_KEY = "mindmitra_local_sessions";

const DB_NAME = "mindmitra_local_v1";
const DB_VERSION = 1;
const STORE_PROFILES = "profiles";
const STORE_SESSIONS = "sessions";

export type SyncStatus = "synced" | "local_only";

export interface LocalProfile extends Profile {
  sync_status?: SyncStatus;
}

export interface LocalSessionRecord extends SessionSummary {
  profile_id: string;
}

export function getInstallationId(): string {
  let id = localStorage.getItem(INSTALL_ID_KEY);
  if (!id) {
    const rand =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID().replace(/-/g, "").slice(0, 16)
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    id = `inst_${rand}`;
    localStorage.setItem(INSTALL_ID_KEY, id);
  }
  return id;
}

export function generateProfileId(): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().replace(/-/g, "").slice(0, 12)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `prof_${rand}`;
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_PROFILES)) {
          db.createObjectStore(STORE_PROFILES, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(STORE_SESSIONS)) {
          db.createObjectStore(STORE_SESSIONS, { keyPath: "id" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function readLsProfiles(): LocalProfile[] {
  try {
    const raw = localStorage.getItem(LS_PROFILES_KEY);
    return raw ? (JSON.parse(raw) as LocalProfile[]) : [];
  } catch {
    return [];
  }
}

function writeLsProfiles(items: LocalProfile[]): void {
  try {
    localStorage.setItem(LS_PROFILES_KEY, JSON.stringify(items));
  } catch {
    // ignore quota errors
  }
}

function readLsSessions(): LocalSessionRecord[] {
  try {
    const raw = localStorage.getItem(LS_SESSIONS_KEY);
    return raw ? (JSON.parse(raw) as LocalSessionRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLsSessions(items: LocalSessionRecord[]): void {
  try {
    localStorage.setItem(LS_SESSIONS_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export async function getLocalProfiles(): Promise<LocalProfile[]> {
  const db = await openDb();
  if (!db) return readLsProfiles();
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_PROFILES, "readonly");
      const store = tx.objectStore(STORE_PROFILES);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result as LocalProfile[]) || [];
        resolve(list.sort((a, b) => a.created_at.localeCompare(b.created_at)));
      };
      req.onerror = () => resolve(readLsProfiles());
    } catch {
      resolve(readLsProfiles());
    }
  });
}

export async function saveLocalProfile(profile: LocalProfile): Promise<void> {
  const existing = readLsProfiles().filter((p) => p.id !== profile.id);
  writeLsProfiles([...existing, profile]);

  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_PROFILES, "readwrite");
      tx.objectStore(STORE_PROFILES).put(profile);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function updateLocalProfile(
  profileId: string,
  patch: { gentle_mode?: boolean; preferred_language?: Language; sync_status?: SyncStatus }
): Promise<LocalProfile | null> {
  const list = await getLocalProfiles();
  const target = list.find((p) => p.id === profileId);
  if (!target) return null;
  const updated: LocalProfile = { ...target, ...patch };
  await saveLocalProfile(updated);
  return updated;
}

export async function deleteLocalProfile(profileId: string): Promise<void> {
  writeLsProfiles(readLsProfiles().filter((p) => p.id !== profileId));
  writeLsSessions(readLsSessions().filter((s) => s.profile_id !== profileId));

  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction([STORE_PROFILES, STORE_SESSIONS], "readwrite");
      tx.objectStore(STORE_PROFILES).delete(profileId);
      const sessStore = tx.objectStore(STORE_SESSIONS);
      const req = sessStore.getAll();
      req.onsuccess = () => {
        const all = (req.result as LocalSessionRecord[]) || [];
        for (const s of all) {
          if (s.profile_id === profileId) {
            sessStore.delete(s.id);
          }
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function recordLocalSession(record: LocalSessionRecord): Promise<void> {
  const existing = readLsSessions().filter((s) => s.id !== record.id);
  writeLsSessions([...existing, record]);

  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_SESSIONS, "readwrite");
      tx.objectStore(STORE_SESSIONS).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function getLocalSessions(profileId?: string): Promise<LocalSessionRecord[]> {
  const db = await openDb();
  let list: LocalSessionRecord[] = [];
  if (!db) {
    list = readLsSessions();
  } else {
    list = await new Promise<LocalSessionRecord[]>((resolve) => {
      try {
        const tx = db.transaction(STORE_SESSIONS, "readonly");
        const req = tx.objectStore(STORE_SESSIONS).getAll();
        req.onsuccess = () => resolve((req.result as LocalSessionRecord[]) || []);
        req.onerror = () => resolve(readLsSessions());
      } catch {
        resolve(readLsSessions());
      }
    });
  }
  return profileId ? list.filter((s) => s.profile_id === profileId) : list;
}

export async function buildLocalProgress(profile: Profile): Promise<ProgressData> {
  const sessions = await getLocalSessions(profile.id);
  const count = sessions.length;
  const avg = count ? Math.round((sessions.reduce((a, s) => a + s.score, 0) / count) * 10) / 10 : 0;
  const best = count ? Math.max(...sessions.map((s) => s.score)) : 0;
  const totalCorr = sessions.reduce((a, s) => a + s.correct, 0);
  const totalQ = sessions.reduce((a, s) => a + Math.max(s.total, 1), 0);
  const acc = count ? Math.round((totalCorr / totalQ) * 1000) / 10 : 0;
  const mins = Math.floor(sessions.reduce((a, s) => a + s.duration, 0) / 60);
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayCount = sessions.filter((s) => s.date.startsWith(todayStr)).length;
  const mix: Record<string, number> = {};
  for (const s of sessions) {
    mix[s.game] = (mix[s.game] || 0) + 1;
  }

  return {
    profile,
    sessions_completed: count,
    average_score: avg,
    best_score: best,
    answer_accuracy: acc,
    practice_minutes: mins,
    today_activities: todayCount,
    daily_goal: 3,
    game_types_played: Object.keys(mix).length,
    skills: [],
    recent_sessions: [...sessions].reverse(),
    activity_mix: mix,
    strongest_activity: Object.keys(mix)[0] || null,
  };
}

export async function buildLocalCaregiverOverview(): Promise<CaregiverOverview> {
  const profiles = await getLocalProfiles();
  const sessions = await getLocalSessions();
  const byId = new Map(profiles.map((p) => [p.id, p]));
  const mix: Record<string, number> = {};
  const gameScores: Record<string, number[]> = {};
  const playerBuckets = new Map<string, LocalSessionRecord[]>();

  for (const s of sessions) {
    mix[s.game] = (mix[s.game] || 0) + 1;
    if (!gameScores[s.game]) gameScores[s.game] = [];
    gameScores[s.game].push(s.score);
    const list = playerBuckets.get(s.profile_id) || [];
    list.push(s);
    playerBuckets.set(s.profile_id, list);
  }

  const avgByActivity: Record<string, number> = {};
  for (const [g, scores] of Object.entries(gameScores)) {
    avgByActivity[g] = Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10;
  }

  const playerSummaries = Array.from(playerBuckets.entries()).map(([pid, list]) => {
    const p = byId.get(pid);
    return {
      player: p?.name || "Player",
      avatar: p?.avatar || "🙂",
      sessions: list.length,
      average_score: Math.round((list.reduce((a, s) => a + s.score, 0) / list.length) * 10) / 10,
      correct_answers: list.reduce((a, s) => a + s.correct, 0),
      practice_minutes: Math.round((list.reduce((a, s) => a + s.duration, 0) / 60) * 10) / 10,
    };
  });

  const recentRecords = [...sessions].reverse().slice(0, 25).map((s) => ({
    player: byId.get(s.profile_id)?.name || "Player",
    date: s.date,
    game: s.game,
    mode: s.mode,
    language: s.language,
    score: s.score,
    correct: s.correct,
    total: s.total,
    difficulty: s.difficulty,
    duration: s.duration,
  }));

  const avgScore = sessions.length
    ? Math.round((sessions.reduce((a, s) => a + s.score, 0) / sessions.length) * 10) / 10
    : 0;

  return {
    household_name: "MindMitra Local Household",
    sessions_recorded: sessions.length,
    profiles_included: profiles.length,
    average_score: avgScore,
    practice_minutes: Math.floor(sessions.reduce((a, s) => a + s.duration, 0) / 60),
    activity_mix: mix,
    average_score_by_activity: avgByActivity,
    player_summaries: playerSummaries,
    recent_records: recentRecords,
    privacy_note:
      "Showing profiles stored on this browser installation. Local-first storage does not provide multi-device authentication.",
  };
}
