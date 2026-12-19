import { leaderboard } from "@/lib/roster";
import {
  sanitizeCountry,
  sanitizeName,
  sanitizeRating,
} from "@/lib/sanitize";
import { arenaSnapshot } from "@/lib/store";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const name = sanitizeName(url.searchParams.get("name") ?? "");
  const country = sanitizeCountry(url.searchParams.get("country") ?? "");
  const rating = sanitizeRating(Number(url.searchParams.get("rating")));
  const streak = Math.max(0, Math.min(99, Math.round(Number(url.searchParams.get("streak") ?? 0) || 0)));
  const snap = arenaSnapshot();
  const you =
    name && country
      ? { name, countryCode: country.code, rating, streak }
      : undefined;
  const standing = leaderboard(you);
  return Response.json({
    ...snap,
    board: standing.board,
    youRank: standing.youRank,
  });
}
