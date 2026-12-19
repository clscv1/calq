export type Mode = "lightning" | "mixed" | "expert";

export type Op = "+" | "-" | "×" | "÷";

export type DuelStatus = "countdown" | "playing" | "finished";

export type Outcome = "win" | "loss" | "draw";

export type PublicPlayer = {
  id: string;
  name: string;
  countryCode: string;
  countryName: string;
  city: string;
  rating: number;
};

export type PublicQuestion = {
  index: number;
  left: number;
  right: number;
  op: Op;
  digits: number;
};

export type DuelView = {
  id: string;
  mode: Mode;
  status: DuelStatus;
  serverNow: number;
  startsAt: number;
  endsAt: number;
  you: PublicPlayer & {
    score: number;
    wrongs: number;
    cooldownMs: number;
  };
  opponent: PublicPlayer & {
    score: number;
  };
  question: PublicQuestion | null;
  result: {
    outcome: Outcome;
    yourRating: number;
    ratingDelta: number;
    opponentRating: number;
    yourScore: number;
    opponentScore: number;
    accuracy: number;
    reason: "time" | "forfeit";
  } | null;
};

export type FeedItem = {
  id: string;
  winnerName: string;
  winnerCountry: string;
  loserName: string;
  loserCountry: string;
  winnerScore: number;
  loserScore: number;
  mode: Mode;
  at: number;
};

export type BoardRow = {
  rank: number;
  name: string;
  countryCode: string;
  countryName: string;
  rating: number;
  streak: number;
};
