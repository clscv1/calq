import { leaderboard } from "@/lib/roster";
import {
  sanitizeAnswer,
  sanitizeCountry,
  sanitizeMode,
  sanitizeName,
  sanitizeRating,
  sanitizeToken,
} from "@/lib/sanitize";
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
import type { BoardRow, DuelView, FeedItem, Mode } from "@/lib/types";

export type Arena = {
  online: number;
  countriesLive: string[];
  feed: FeedItem[];
  board: BoardRow[];
  youRank: number | null;
};

export function loadArena(profile: Pick<Profile, "name" | "countryCode" | "rating" | "streak">): Arena {
  const standing = leaderboard({
    name: profile.name,
    countryCode: profile.countryCode,
    rating: profile.rating,
    streak: profile.streak,
  });
  return {
    ...arenaSnapshot(),
    board: standing.board,
    youRank: standing.youRank,
  };
}

export function startSearch(input: {
  token: string;
  name: string;
  countryCode: string;
  rating: number;
  mode: Mode;
}) {
  const token = sanitizeToken(input.token);
  const name = sanitizeName(input.name);
  const country = sanitizeCountry(input.countryCode);
  const mode = sanitizeMode(input.mode);
  if (!token || !name || !country || !mode) {
    return { error: "Check your name, country, and mode." as const };
  }
  return joinQueue({
    token,
    name,
    countryCode: country.code,
    rating: sanitizeRating(input.rating),
    mode,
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
