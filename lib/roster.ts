import { COUNTRIES, COUNTRY_BY_CODE } from "@/lib/countries";
import type { FeedItem, Mode } from "@/lib/types";

function hash(input: string) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function dayKey() {
  return new Date().toISOString().slice(0, 10);
}

export type RosterPlayer = {
  name: string;
  countryCode: string;
  countryName: string;
  rating: number;
  streak: number;
};

const BASE: { name: string; country: string; rating: number; streak: number }[] = [
  { name: "Minjun", country: "KR", rating: 2384, streak: 14 },
  { name: "Aiko", country: "JP", rating: 2310, streak: 9 },
  { name: "Priya", country: "IN", rating: 2246, streak: 11 },
  { name: "Kenji", country: "JP", rating: 2198, streak: 4 },
  { name: "Sofia", country: "BR", rating: 2144, streak: 7 },
  { name: "Jordan", country: "US", rating: 2091, streak: 3 },
  { name: "Chioma", country: "NG", rating: 2048, streak: 8 },
  { name: "Hugo", country: "FR", rating: 1996, streak: 2 },
  { name: "Linh", country: "VN", rating: 1954, streak: 6 },
  { name: "Elif", country: "TR", rating: 1912, streak: 5 },
  { name: "Mateo", country: "MX", rating: 1877, streak: 1 },
  { name: "Isla", country: "GB", rating: 1840, streak: 10 },
  { name: "Thabo", country: "ZA", rating: 1799, streak: 4 },
  { name: "Wei", country: "SG", rating: 1762, streak: 12 },
  { name: "Camila", country: "AR", rating: 1724, streak: 3 },
  { name: "Oskar", country: "SE", rating: 1690, streak: 2 },
  { name: "Putri", country: "ID", rating: 1655, streak: 6 },
  { name: "Omar", country: "EG", rating: 1618, streak: 1 },
  { name: "Giulia", country: "IT", rating: 1582, streak: 5 },
  { name: "Amina", country: "KE", rating: 1544, streak: 8 },
  { name: "Diego", country: "CO", rating: 1508, streak: 2 },
  { name: "Zofia", country: "PL", rating: 1471, streak: 4 },
  { name: "Fahim", country: "BD", rating: 1436, streak: 7 },
  { name: "Ayesha", country: "PK", rating: 1402, streak: 3 },
  { name: "Lars", country: "NL", rating: 1366, streak: 1 },
  { name: "Nalin", country: "TH", rating: 1330, streak: 9 },
  { name: "Fatima", country: "AE", rating: 1294, streak: 2 },
  { name: "Ines", country: "PT", rating: 1260, streak: 4 },
  { name: "Andrei", country: "RO", rating: 1224, streak: 0 },
  { name: "Ama", country: "GH", rating: 1192, streak: 5 },
];

export function worldRoster(): RosterPlayer[] {
  const seed = hash(dayKey());
  return BASE.map((row, index) => {
    const country = COUNTRY_BY_CODE.get(row.country)!;
    const wobble = ((seed >> (index % 24)) & 15) - 7;
    return {
      name: row.name,
      countryCode: country.code,
      countryName: country.name,
      rating: row.rating + wobble,
      streak: row.streak,
    };
  }).sort((a, b) => b.rating - a.rating);
}

export function leaderboard(you?: { name: string; countryCode: string; rating: number; streak: number }) {
  const roster = worldRoster();
  const rows: RosterPlayer[] = [...roster];
  if (you) {
    const exists = rows.find((r) => r.name === you.name && r.countryCode === you.countryCode);
    if (exists) {
      exists.rating = Math.max(exists.rating, you.rating);
      exists.streak = Math.max(exists.streak, you.streak);
    } else {
      const country = COUNTRY_BY_CODE.get(you.countryCode);
      rows.push({
        name: you.name,
        countryCode: you.countryCode,
        countryName: country?.name ?? you.countryCode,
        rating: you.rating,
        streak: you.streak,
      });
    }
    rows.sort((a, b) => b.rating - a.rating);
  }
  const youRank =
    you != null
      ? rows.findIndex((r) => r.name === you.name && r.countryCode === you.countryCode) + 1
      : 0;
  return {
    board: rows.slice(0, 20).map((row, i) => ({
      rank: i + 1,
      name: row.name,
      countryCode: row.countryCode,
      countryName: row.countryName,
      rating: row.rating,
      streak: row.streak,
    })),
    youRank: youRank || null,
  };
}

export function pickOpponent(playerCountry: string, playerRating: number) {
  const pool = COUNTRIES.filter((c) => c.code !== playerCountry);
  const country = pool[Math.floor(Math.random() * pool.length)]!;
  const name = country.names[Math.floor(Math.random() * country.names.length)]!;
  const spread = 80 + Math.floor(Math.random() * 90);
  const sign = Math.random() < 0.45 ? -1 : 1;
  const rating = Math.max(980, Math.min(2500, playerRating + sign * spread));
  return {
    name,
    countryCode: country.code,
    countryName: country.name,
    city: country.city,
    rating,
  };
}

export function botPace(rating: number) {
  const t = Math.max(0, Math.min(1, (rating - 900) / 1600));
  return {
    meanMs: 3100 - t * 2400,
    accuracy: 0.74 + t * 0.24,
  };
}

const MODES: Mode[] = ["lightning", "mixed", "expert"];

export function syntheticFeed(now: number): FeedItem[] {
  const seed = hash(`${dayKey()}:${Math.floor(now / 8000)}`);
  const roster = worldRoster();
  const items: FeedItem[] = [];
  for (let i = 0; i < 8; i++) {
    const a = roster[(seed + i * 7) % roster.length]!;
    let b = roster[(seed + i * 13 + 3) % roster.length]!;
    if (b.name === a.name) b = roster[(i + 1) % roster.length]!;
    const high = 12 + ((seed >> i) & 11);
    const low = Math.max(4, high - 2 - (i % 6));
    items.push({
      id: `feed-${seed}-${i}`,
      winnerName: a.name,
      winnerCountry: a.countryCode,
      loserName: b.name,
      loserCountry: b.countryCode,
      winnerScore: high,
      loserScore: low,
      mode: MODES[i % 3]!,
      at: now - (i * 9000 + (seed % 4000)),
    });
  }
  return items;
}

export function liveCountries(now: number) {
  const seed = hash(`live:${Math.floor(now / 5000)}`);
  return COUNTRIES.filter((_, i) => ((seed >> (i % 24)) & 3) !== 0)
    .slice(0, 12)
    .map((c) => c.code);
}

export function estimatedOnline(now: number, extra: number) {
  const hour = new Date(now).getUTCHours();
  const wave = Math.round(40 * Math.sin((hour / 24) * Math.PI * 2));
  return 186 + wave + extra + (Math.floor(now / 7000) % 9);
}
