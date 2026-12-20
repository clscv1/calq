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

export type CountryStanding = {
  rank: number;
  countryCode: string;
  countryName: string;
  wins: number;
};

