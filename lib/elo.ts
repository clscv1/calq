export const START_RATING = 1200;
export const ELO_K = 32;

export type Rank = {
  name: string;
  min: number;
  color: string;
};

export const RANKS: Rank[] = [
  { name: "Spark", min: 0, color: "#94a3b8" },
  { name: "Bronze", min: 1000, color: "#c08457" },
  { name: "Silver", min: 1200, color: "#cbd5e1" },
  { name: "Gold", min: 1400, color: "#f5c542" },
  { name: "Platinum", min: 1600, color: "#7dd3c7" },
  { name: "Diamond", min: 1800, color: "#7cb8ff" },
  { name: "Master", min: 2000, color: "#c084fc" },
  { name: "Grandmaster", min: 2400, color: "#ff6b6b" },
];

export function rankFor(rating: number) {
  let current = RANKS[0]!;
  for (const rank of RANKS) {
    if (rating >= rank.min) current = rank;
  }
  return current;
}

export function expectedScore(rating: number, opponent: number) {
  return 1 / (1 + 10 ** ((opponent - rating) / 400));
}

export function ratingDelta(rating: number, opponent: number, score: 0 | 0.5 | 1) {
  const delta = Math.round(ELO_K * (score - expectedScore(rating, opponent)));
  return delta;
}

export function applyElo(a: number, b: number, aScore: 0 | 0.5 | 1) {
  const d = ratingDelta(a, b, aScore);
  return {
    a: Math.max(100, a + d),
    b: Math.max(100, b - d),
    deltaA: d,
    deltaB: -d,
  };
}
