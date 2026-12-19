import { COUNTRY_BY_CODE } from "@/lib/countries";
import { applyElo } from "@/lib/elo";
import { makeQuestionBank, type InternalQuestion } from "@/lib/questions";
import { botPace, estimatedOnline, liveCountries, pickOpponent, syntheticFeed } from "@/lib/roster";
import type { DuelStatus, DuelView, FeedItem, Mode, PublicPlayer } from "@/lib/types";

const COUNTDOWN_MS = 3000;
const DUEL_MS = 60_000;
const WRONG_COOLDOWN_MS = 500;
const BOT_WAIT_MIN = 1800;
const BOT_WAIT_MAX = 3800;
const STALE_MS = 12_000;
const GAME_TTL_MS = 15 * 60_000;
const MAX_GAMES = 200;
const MAX_QUEUE = 50;

type Side = {
  id: string;
  token: string;
  name: string;
  countryCode: string;
  city: string;
  rating: number;
  isBot: boolean;
  score: number;
  wrongs: number;
  attempts: number;
  questionIndex: number;
  cooldownUntil: number;
  nextBotAt: number;
  lastSeen: number;
  lastAnswerAt: number;
  ratingDelta: number;
  newRating: number;
};

type Game = {
  id: string;
  mode: Mode;
  status: DuelStatus;
  startsAt: number;
  endsAt: number;
  sides: [Side, Side];
  questions: InternalQuestion[];
  finishedReason: "time" | "forfeit" | null;
  createdAt: number;
};

type QueueEntry = {
  token: string;
  name: string;
  countryCode: string;
  rating: number;
  mode: Mode;
  queuedAt: number;
  botAt: number;
};

type Store = {
  games: Map<string, Game>;
  queue: QueueEntry[];
  tokenToGame: Map<string, string>;
  feed: FeedItem[];
};

const globalStore = globalThis as typeof globalThis & { __calqStore?: Store };

function store(): Store {
  if (!globalStore.__calqStore) {
    globalStore.__calqStore = {
      games: new Map(),
      queue: [],
      tokenToGame: new Map(),
      feed: [],
    };
  }
  return globalStore.__calqStore;
}

function now() {
  return Date.now();
}

function id(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
}

function countryMeta(code: string) {
  const country = COUNTRY_BY_CODE.get(code);
  return {
    countryName: country?.name ?? code,
    city: country?.city ?? "",
  };
}

function publicPlayer(side: Side): PublicPlayer {
  const meta = countryMeta(side.countryCode);
  return {
    id: side.id,
    name: side.name,
    countryCode: side.countryCode,
    countryName: meta.countryName,
    city: meta.city || side.city,
    rating: side.rating,
  };
}

function viewFor(game: Game, token: string): DuelView | null {
  tickGame(game);
  const you = game.sides.find((s) => s.token === token);
  const opponent = game.sides.find((s) => s.token !== token);
  if (!you || !opponent) return null;
  you.lastSeen = now();
  const question = game.questions[you.questionIndex] ?? null;
  const remainingCooldown = Math.max(0, you.cooldownUntil - now());
  const result =
    game.status === "finished"
      ? {
          outcome: (you.score === opponent.score
            ? "draw"
            : you.score > opponent.score
              ? "win"
              : "loss") as "win" | "loss" | "draw",
          yourRating: you.newRating || you.rating,
          ratingDelta: you.ratingDelta,
          opponentRating: opponent.newRating || opponent.rating,
          yourScore: you.score,
          opponentScore: opponent.score,
          accuracy: you.attempts === 0 ? 0 : you.score / you.attempts,
          reason: game.finishedReason ?? "time",
        }
      : null;

  return {
    id: game.id,
    mode: game.mode,
    status: game.status,
    serverNow: now(),
    startsAt: game.startsAt,
    endsAt: game.endsAt,
    you: {
      ...publicPlayer(you),
      score: you.score,
      wrongs: you.wrongs,
      cooldownMs: remainingCooldown,
    },
    opponent: {
      ...publicPlayer(opponent),
      score: opponent.score,
    },
    question:
      game.status === "playing" && question
        ? {
            index: you.questionIndex,
            left: question.left,
            right: question.right,
            op: question.op,
            digits: String(Math.abs(question.answer)).length,
          }
        : null,
    result,
  };
}

function makeSide(input: {
  token: string;
  name: string;
  countryCode: string;
  rating: number;
  isBot: boolean;
  at: number;
}): Side {
  const meta = countryMeta(input.countryCode);
  const pace = botPace(input.rating);
  return {
    id: id("p"),
    token: input.token,
    name: input.name,
    countryCode: input.countryCode,
    city: meta.city,
    rating: input.rating,
    isBot: input.isBot,
    score: 0,
    wrongs: 0,
    attempts: 0,
    questionIndex: 0,
    cooldownUntil: 0,
    nextBotAt: input.at + COUNTDOWN_MS + pace.meanMs * (0.7 + Math.random() * 0.5),
    lastSeen: input.at,
    lastAnswerAt: 0,
    ratingDelta: 0,
    newRating: input.rating,
  };
}

function startGame(a: Omit<Parameters<typeof makeSide>[0], "at" | "isBot">, b: Omit<Parameters<typeof makeSide>[0], "at">, mode: Mode) {
  prune();
  const games = store().games;
  if (games.size >= MAX_GAMES) {
    const oldest = [...games.values()].sort((x, y) => x.createdAt - y.createdAt)[0];
    if (oldest) removeGame(oldest.id);
  }
  const at = now();
  const game: Game = {
    id: id("duel"),
    mode,
    status: "countdown",
    startsAt: at + COUNTDOWN_MS,
    endsAt: at + COUNTDOWN_MS + DUEL_MS,
    sides: [
      makeSide({ ...a, isBot: false, at }),
      makeSide({ ...b, isBot: b.isBot, at }),
    ],
    questions: makeQuestionBank(mode),
    finishedReason: null,
    createdAt: at,
  };
  games.set(game.id, game);
  store().tokenToGame.set(a.token, game.id);
  if (!b.isBot) store().tokenToGame.set(b.token, game.id);
  return game;
}

function removeGame(gameId: string) {
  const game = store().games.get(gameId);
  if (!game) return;
  for (const side of game.sides) {
    if (store().tokenToGame.get(side.token) === gameId) {
      store().tokenToGame.delete(side.token);
    }
  }
  store().games.delete(gameId);
}

function prune() {
  const t = now();
  for (const game of store().games.values()) {
    if (t - game.createdAt > GAME_TTL_MS) removeGame(game.id);
  }
  store().queue = store().queue.filter((q) => t - q.queuedAt < 60_000);
  store().feed = store().feed.filter((f) => t - f.at < 120_000);
}

function finishGame(game: Game, reason: "time" | "forfeit", forfeitToken?: string) {
  if (game.status === "finished") return;
  game.status = "finished";
  game.finishedReason = reason;
  if (reason === "forfeit" && forfeitToken) {
    const loser = game.sides.find((s) => s.token === forfeitToken);
    const winner = game.sides.find((s) => s.token !== forfeitToken);
    if (loser && winner && winner.score <= loser.score) {
      winner.score = loser.score + 1;
    }
  }
  const [a, b] = game.sides;
  const aScore: 0 | 0.5 | 1 = a.score === b.score ? 0.5 : a.score > b.score ? 1 : 0;
  const elo = applyElo(a.rating, b.rating, aScore);
  a.newRating = elo.a;
  b.newRating = elo.b;
  a.ratingDelta = elo.deltaA;
  b.ratingDelta = elo.deltaB;
  const winner = a.score >= b.score ? a : b;
  const loser = winner === a ? b : a;
  store().feed.unshift({
    id: game.id,
    winnerName: winner.name,
    winnerCountry: winner.countryCode,
    loserName: loser.name,
    loserCountry: loser.countryCode,
    winnerScore: winner.score,
    loserScore: loser.score,
    mode: game.mode,
    at: now(),
  });
  store().feed = store().feed.slice(0, 24);
}

function tickBot(game: Game, bot: Side) {
  if (!bot.isBot || game.status !== "playing") return;
  const pace = botPace(bot.rating);
  let cursor = bot.nextBotAt;
  const t = now();
  let steps = 0;
  while (cursor <= t && game.status === "playing" && bot.questionIndex < game.questions.length && steps < 40) {
    bot.attempts += 1;
    steps += 1;
    const hit = Math.random() < pace.accuracy;
    if (hit) {
      bot.score += 1;
      bot.questionIndex += 1;
      cursor += pace.meanMs * (0.55 + Math.random() * 0.7);
    } else {
      bot.wrongs += 1;
      cursor += WRONG_COOLDOWN_MS + pace.meanMs * 0.25;
    }
    bot.nextBotAt = cursor;
  }
}

function tickGame(game: Game) {
  const t = now();
  if (game.status === "countdown" && t >= game.startsAt) {
    game.status = "playing";
  }
  if (game.status === "playing") {
    for (const side of game.sides) {
      if (side.isBot) tickBot(game, side);
      if (!side.isBot && t - side.lastSeen > STALE_MS) {
        finishGame(game, "forfeit", side.token);
        return;
      }
    }
  }
  if (game.status === "playing" && t >= game.endsAt) {
    finishGame(game, "time");
  }
}

export function joinQueue(input: {
  token: string;
  name: string;
  countryCode: string;
  rating: number;
  mode: Mode;
}) {
  prune();
  const existingId = store().tokenToGame.get(input.token);
  if (existingId) {
    const game = store().games.get(existingId);
    if (game && game.status !== "finished") {
      return { status: "matched" as const, duelId: game.id };
    }
    store().tokenToGame.delete(input.token);
  }

  const already = store().queue.find((q) => q.token === input.token);
  if (already) {
    return settleQueue(already);
  }

  const opponent = store().queue.find(
    (q) => q.mode === input.mode && q.token !== input.token
  );
  if (opponent) {
    store().queue = store().queue.filter((q) => q.token !== opponent.token);
    const game = startGame(
      input,
      {
        token: opponent.token,
        name: opponent.name,
        countryCode: opponent.countryCode,
        rating: opponent.rating,
        isBot: false,
      },
      input.mode
    );
    return { status: "matched" as const, duelId: game.id };
  }

  if (store().queue.length >= MAX_QUEUE) {
    store().queue.shift();
  }

  const wait = BOT_WAIT_MIN + Math.floor(Math.random() * (BOT_WAIT_MAX - BOT_WAIT_MIN));
  const entry: QueueEntry = {
    ...input,
    queuedAt: now(),
    botAt: now() + wait,
  };
  store().queue.push(entry);
  return settleQueue(entry);
}

export function pollQueue(token: string) {
  prune();
  const existingId = store().tokenToGame.get(token);
  if (existingId) {
    const game = store().games.get(existingId);
    if (game) return { status: "matched" as const, duelId: game.id };
  }
  const entry = store().queue.find((q) => q.token === token);
  if (!entry) return { status: "idle" as const };
  return settleQueue(entry);
}

function settleQueue(entry: QueueEntry) {
  const opponent = store().queue.find(
    (q) => q.mode === entry.mode && q.token !== entry.token
  );
  if (opponent) {
    store().queue = store().queue.filter(
      (q) => q.token !== entry.token && q.token !== opponent.token
    );
    const game = startGame(
      entry,
      {
        token: opponent.token,
        name: opponent.name,
        countryCode: opponent.countryCode,
        rating: opponent.rating,
        isBot: false,
      },
      entry.mode
    );
    return { status: "matched" as const, duelId: game.id };
  }

  if (now() >= entry.botAt) {
    store().queue = store().queue.filter((q) => q.token !== entry.token);
    const bot = pickOpponent(entry.countryCode, entry.rating);
    const game = startGame(
      entry,
      {
        token: id("bot"),
        name: bot.name,
        countryCode: bot.countryCode,
        rating: bot.rating,
        isBot: true,
      },
      entry.mode
    );
    return { status: "matched" as const, duelId: game.id };
  }

  return {
    status: "searching" as const,
    waitMs: Math.max(0, entry.botAt - now()),
    scanning: liveCountries(now()),
  };
}

export function cancelQueue(token: string) {
  store().queue = store().queue.filter((q) => q.token !== token);
  return { ok: true };
}

export function getDuel(id: string, token: string) {
  prune();
  const game = store().games.get(id);
  if (!game) return null;
  if (!game.sides.some((s) => s.token === token)) return null;
  return viewFor(game, token);
}

export function submitAnswer(id: string, token: string, answer: number) {
  prune();
  const game = store().games.get(id);
  if (!game) return { error: "not_found" as const };
  const you = game.sides.find((s) => s.token === token);
  if (!you) return { error: "not_found" as const };
  you.lastSeen = now();
  tickGame(game);
  if (game.status !== "playing") {
    return { ok: true as const, view: viewFor(game, token)! };
  }
  if (now() < you.cooldownUntil) {
    return { ok: true as const, correct: false, view: viewFor(game, token)! };
  }
  const question = game.questions[you.questionIndex];
  if (!question) {
    return { ok: true as const, view: viewFor(game, token)! };
  }
  if (now() - you.lastAnswerAt < 80) {
    return { ok: true as const, view: viewFor(game, token)! };
  }
  you.lastAnswerAt = now();
  you.attempts += 1;
  if (answer === question.answer) {
    you.score += 1;
    you.questionIndex += 1;
  } else {
    you.wrongs += 1;
    you.cooldownUntil = now() + WRONG_COOLDOWN_MS;
  }
  tickGame(game);
  return {
    ok: true as const,
    correct: answer === question.answer,
    view: viewFor(game, token)!,
  };
}

export function forfeitDuel(id: string, token: string) {
  const game = store().games.get(id);
  if (!game) return null;
  if (!game.sides.some((s) => s.token === token)) return null;
  tickGame(game);
  if (game.status !== "finished") finishGame(game, "forfeit", token);
  return viewFor(game, token);
}

export function arenaSnapshot() {
  prune();
  const t = now();
  const live = liveCountries(t);
  const extra = store().games.size * 2 + store().queue.length;
  const realFeed = store().feed;
  const feed = [...realFeed, ...syntheticFeed(t)]
    .sort((a, b) => b.at - a.at)
    .slice(0, 10);
  return {
    online: estimatedOnline(t, extra),
    countriesLive: live,
    feed,
    searching: store().queue.length,
    duels: [...store().games.values()].filter((g) => g.status !== "finished").length,
  };
}
