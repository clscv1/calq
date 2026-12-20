import {
  sanitizeAnswer,
  sanitizeCountry,
  sanitizeName,
  sanitizeToken,
} from "@/lib/sanitize";
import { countryStandings } from "@/lib/roster";
import {
  arenaSnapshot,
  cancelQueue,
  forfeitDuel,
  getDuel,
  joinQueue,
  pollQueue,
  submitAnswer,
} from "@/lib/store";
import type { Profile } from "@/lib/profile";
import type { CountryStanding, DuelView, FeedItem } from "@/lib/types";

export type Arena = {
  online: number;
  feed: FeedItem[];
  board: CountryStanding[];
};

export function loadArena(_profile: Pick<Profile, "countryCode">): Arena {
  return {
    ...arenaSnapshot(),
    board: countryStandings(),
  };
}

export function startSearch(input: {
  token: string;
  name: string;
  countryCode: string;
}) {
  const token = sanitizeToken(input.token);
  const name = sanitizeName(input.name) ?? "You";
  const country = sanitizeCountry(input.countryCode);
  if (!token || !country) {
    return { error: "Check your country." as const };
  }
  return joinQueue({
    token,
    name,
    countryCode: country.code,
  });
}

export function checkSearch(token: string) {
  const clean = sanitizeToken(token);
  if (!clean) return { status: "idle" as const };
  return pollQueue(clean);
}

export function stopSearch(token: string) {
  const clean = sanitizeToken(token);
  if (clean) cancelQueue(clean);
}

export function loadDuel(id: string, token: string): DuelView | null {
  const clean = sanitizeToken(token);
  if (!clean) return null;
  return getDuel(id, clean);
}

export function sendDuelAnswer(id: string, token: string, answer: string | number) {
  const clean = sanitizeToken(token);
  const value = sanitizeAnswer(answer);
  if (!clean || value === null) return { error: "Enter a number." as const };
  return submitAnswer(id, clean, value);
}

export function leaveDuel(id: string, token: string) {
  const clean = sanitizeToken(token);
  if (!clean) return null;
  return forfeitDuel(id, clean);
}
