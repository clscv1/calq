import { guessCountryCode } from "@/lib/countries";
import type { Mode, Outcome } from "@/lib/types";

export type MatchRecord = {
  opponent: string;
  countryCode: string;
  outcome: Outcome;
  you: number;
  them: number;
  mode: Mode;
  at: number;
};

export const PLAYER_LABEL = "You";

export type Profile = {
  name: string;
  joined: boolean;
  countryCode: string;
  streak: number;
  bestStreak: number;
  lastPlayDay: string;
  wins: number;
  losses: number;
  draws: number;
  solved: number;
  history: MatchRecord[];
};

const KEY = "calq.profile.v1";

export function emptyProfile(): Profile {
  return {
    name: PLAYER_LABEL,
    joined: false,
    countryCode: guessCountryCode(),
    streak: 0,
    bestStreak: 0,
    lastPlayDay: "",
    wins: 0,
    losses: 0,
    draws: 0,
    solved: 0,
    history: [],
  };
}

export function loadProfile(): Profile {
  const base = emptyProfile();
  if (typeof window === "undefined") return base;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Profile>;
    const hadName = typeof parsed.name === "string" && parsed.name.trim().length >= 2;
    return {
      ...base,
      ...parsed,
      name: PLAYER_LABEL,
      joined: parsed.joined === true || hadName,
      history: Array.isArray(parsed.history)
        ? parsed.history.slice(0, 20).map((match) => ({
            opponent: match.opponent,
            countryCode: match.countryCode,
            outcome: match.outcome,
            you: match.you,
            them: match.them,
            mode: match.mode,
            at: match.at,
          }))
        : [],
    };
  } catch {
    return base;
  }
}

export function saveProfile(profile: Profile) {
  localStorage.setItem(KEY, JSON.stringify(profile));
}

export function sessionToken() {
  const existing = sessionStorage.getItem("calq.token");
  if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) return existing;
  const token = `p_${crypto.randomUUID().replace(/-/g, "")}`;
  sessionStorage.setItem("calq.token", token);
  return token;
}

export function todayKey() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return parts;
}
