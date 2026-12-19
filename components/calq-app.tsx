"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Flame, Globe2, Swords, Trophy, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Flag } from "@/components/flag";
import { Keypad } from "@/components/keypad";
import { COUNTRIES, COUNTRY_BY_CODE } from "@/lib/countries";
import { rankFor, START_RATING } from "@/lib/elo";
import {
  loadProfile,
  saveProfile,
  sessionToken,
  todayKey,
  type Profile,
} from "@/lib/profile";
import type { BoardRow, DuelView, FeedItem, Mode } from "@/lib/types";
import { cn } from "@/lib/utils";

type Tab = "play" | "board" | "you";
type Phase = "home" | "searching" | "duel";
type Arena = {
  online: number;
  countriesLive: string[];
  feed: FeedItem[];
  board: BoardRow[];
  youRank: number | null;
};

const MODES: { id: Mode; title: string; blurb: string }[] = [
  { id: "lightning", title: "Lightning", blurb: "Small sums. Pure speed." },
  { id: "mixed", title: "Mixed", blurb: "+ − × ÷ in one minute." },
  { id: "expert", title: "Expert", blurb: "Bigger numbers. Less mercy." },
];

export function CalqApp() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [tab, setTab] = useState<Tab>("play");
  const [mode, setMode] = useState<Mode>("mixed");
  const [phase, setPhase] = useState<Phase>("home");
  const [duel, setDuel] = useState<DuelView | null>(null);
  const [draft, setDraft] = useState("");
  const [flash, setFlash] = useState<"ok" | "bad" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [arena, setArena] = useState<Arena | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(0);
  const [fetchedAt, setFetchedAt] = useState(0);
  const tokenRef = useRef("");
  const duelRef = useRef<DuelView | null>(null);
  const profileRef = useRef<Profile | null>(null);
  const appliedMatch = useRef<string | null>(null);
  const draftRef = useRef("");

  const persist = useCallback((next: Profile) => {
    setProfile(next);
    saveProfile(next);
  }, []);
  const persistRef = useRef(persist);

  const recordResult = useCallback((view: DuelView) => {
    const current = profileRef.current;
    if (!view.result || !current) return;
    if (appliedMatch.current === view.id) return;
    appliedMatch.current = view.id;
    const day = todayKey();
    let streak = current.streak;
    if (current.lastPlayDay === day) {
      // already counted today
    } else if (current.lastPlayDay && isYesterday(current.lastPlayDay, day)) {
      streak += 1;
    } else {
      streak = 1;
    }
    const outcome = view.result.outcome;
    persistRef.current({
      ...current,
      rating: view.result.yourRating,
      streak,
      bestStreak: Math.max(current.bestStreak, streak),
      lastPlayDay: day,
      wins: current.wins + (outcome === "win" ? 1 : 0),
      losses: current.losses + (outcome === "loss" ? 1 : 0),
      draws: current.draws + (outcome === "draw" ? 1 : 0),
      solved: current.solved + view.result.yourScore,
      history: [
        {
          opponent: view.opponent.name,
          countryCode: view.opponent.countryCode,
          outcome,
          you: view.result.yourScore,
          them: view.result.opponentScore,
          delta: view.result.ratingDelta,
          mode: view.mode,
          at: Date.now(),
        },
        ...current.history,
      ].slice(0, 12),
    });
  }, []);

  useEffect(() => {
    tokenRef.current = sessionToken();
    const loaded = loadProfile();
    queueMicrotask(() => {
      setProfile(loaded);
      setNow(Date.now());
    });
  }, []);

  useEffect(() => {
    persistRef.current = persist;
  }, [persist]);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    if (!profile?.name) return;
    let cancelled = false;
    const run = () => {
      const query = new URLSearchParams({
        name: profile.name,
        country: profile.countryCode,
        rating: String(profile.rating),
        streak: String(profile.streak),
      });
      fetch(`/api/arena?${query}`)
        .then(async (res) => {
          if (!res.ok || cancelled) return;
          const data = (await res.json()) as Arena;
          if (!cancelled) setArena(data);
        })
        .catch(() => undefined);
    };
    run();
    const id = setInterval(run, 4000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [profile]);

  useEffect(() => {
    if (phase === "home") return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    duelRef.current = duel;
  }, [duel]);

  useEffect(() => {
    if (phase === "home") return;
    let cancelled = false;
    const tick = async () => {
      const token = tokenRef.current;
      if (phase === "searching") {
        const res = await fetch(`/api/queue?token=${token}`);
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { status: string; duelId?: string };
        if (data.status === "matched" && data.duelId) {
          const duelRes = await fetch(`/api/duel/${data.duelId}?token=${token}`);
          if (!duelRes.ok || cancelled) return;
          const view = (await duelRes.json()) as DuelView;
          setFetchedAt(Date.now());
          setDuel(view);
          setPhase("duel");
          setDraft("");
        }
        return;
      }
      const current = duelRef.current;
      if (!current) return;
      const res = await fetch(`/api/duel/${current.id}?token=${token}`);
      if (!res.ok || cancelled) return;
      const view = (await res.json()) as DuelView;
      setFetchedAt(Date.now());
      setDuel(view);
      if (view.result) recordResult(view);
    };
    tick().catch(() => undefined);
    const id = setInterval(() => tick().catch(() => undefined), 280);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [phase, recordResult]);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  const findDuel = async () => {
    if (!profile) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: tokenRef.current,
          name: profile.name,
          countryCode: profile.countryCode,
          rating: profile.rating,
          mode,
        }),
      });
      const data = (await res.json()) as { status?: string; duelId?: string; error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not find a match.");
        return;
      }
      if (data.status === "matched" && data.duelId) {
        const duelRes = await fetch(`/api/duel/${data.duelId}?token=${tokenRef.current}`);
        const view = (await duelRes.json()) as DuelView;
        setFetchedAt(Date.now());
        setDuel(view);
        setPhase("duel");
        setDraft("");
        return;
      }
      setPhase("searching");
    } catch {
      setError("The arena is unreachable right now.");
    } finally {
      setBusy(false);
    }
  };

  const cancelSearch = async () => {
    await fetch(`/api/queue?token=${tokenRef.current}`, { method: "DELETE" });
    setPhase("home");
  };

  const sendAnswer = useCallback(async () => {
    const current = duelRef.current;
    if (!current || current.status !== "playing" || current.you.cooldownMs > 0) return;
    const sending = draftRef.current.trim();
    if (!sending) return;
    const res = await fetch(`/api/duel/${current.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: tokenRef.current, answer: sending }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as { correct?: boolean; view: DuelView };
    setFetchedAt(Date.now());
    setDuel(data.view);
    if (data.view.result) recordResult(data.view);
    if (data.correct) {
      setDraft("");
      setFlash("ok");
      setTimeout(() => setFlash(null), 180);
    } else {
      setDraft(sending);
      setFlash("bad");
      setTimeout(() => {
        setDraft("");
        setFlash(null);
      }, 420);
    }
  }, [recordResult]);

  const onKey = (key: string) => {
    if (key === "back") {
      setDraft((d) => d.slice(0, -1));
      return;
    }
    if (key === "-") {
      setDraft((d) => (d.startsWith("-") ? d.slice(1) : `-${d}`));
      return;
    }
    setDraft((d) => (d + key).replace(/(?!^)-/g, "").slice(0, 8));
  };

  useEffect(() => {
    if (phase !== "duel") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key >= "0" && event.key <= "9") onKey(event.key);
      else if (event.key === "-") onKey("-");
      else if (event.key === "Backspace") onKey("back");
      else if (event.key === "Enter") {
        event.preventDefault();
        sendAnswer();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, sendAnswer]);

  const leaveDuel = async () => {
    if (duel && duel.status !== "finished") {
      await fetch(`/api/duel/${duel.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: tokenRef.current, forfeit: true }),
      });
    }
    setDuel(null);
    setPhase("home");
    setDraft("");
  };

  if (!profile) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <p className="text-sm text-zinc-400">Opening the arena…</p>
      </main>
    );
  }

  if (!profile.name) {
    return <Onboarding profile={profile} onSave={persist} />;
  }

  if (phase === "searching") {
    return <Searching countries={arena?.countriesLive ?? []} onCancel={cancelSearch} />;
  }

  if (phase === "duel" && duel) {
    return (
      <DuelScreen
        duel={duel}
        now={now}
        fetchedAt={fetchedAt}
        draft={draft}
        flash={flash}
        onKey={onKey}
        onSubmit={sendAnswer}
        onLeave={leaveDuel}
        onRematch={() => {
          setDuel(null);
          setPhase("home");
          setTimeout(() => findDuel(), 50);
        }}
      />
    );
  }

  const rank = rankFor(profile.rating);
  const country = COUNTRY_BY_CODE.get(profile.countryCode);

  return (
    <div className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col px-4 pb-[5.5rem] pt-5">
      <header className="mb-5 flex items-start justify-between gap-3">
        <div>
          <p className="font-heading text-2xl font-black tracking-tight text-lime-300">Calq</p>
          <p className="mt-1 flex items-center gap-2 text-xs text-zinc-400">
            <span className="inline-flex size-1.5 rounded-full bg-lime-300 shadow-[0_0_10px_#bef264]" />
            {arena ? `${arena.online.toLocaleString()} online` : "Connecting"}
            <span className="text-zinc-600">·</span>
            36 countries
          </p>
        </div>
        <div className="rounded-2xl border border-white/8 bg-white/4 px-3 py-2 text-right">
          <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-500">Rating</p>
          <p className="font-mono text-lg font-semibold text-white">{profile.rating}</p>
        </div>
      </header>

      {tab === "play" && (
        <div className="flex flex-1 flex-col gap-5">
          <section className="rounded-3xl border border-white/8 bg-gradient-to-br from-white/8 to-white/3 p-4">
            <div className="flex items-center gap-3">
              <Flag code={profile.countryCode} className="text-3xl" />
              <div className="min-w-0">
                <p className="truncate text-lg font-semibold">{profile.name}</p>
                <p className="text-sm text-zinc-400">
                  {country?.name} · <span style={{ color: rank.color }}>{rank.name}</span>
                </p>
              </div>
              <div className="ml-auto flex items-center gap-1 rounded-full bg-orange-400/15 px-2.5 py-1 text-orange-300">
                <Flame className="size-3.5" />
                <span className="text-xs font-semibold">{profile.streak}d</span>
              </div>
            </div>
          </section>

          <section>
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">Mode</p>
            <div className="grid grid-cols-3 gap-2">
              {MODES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  className={cn(
                    "rounded-2xl border px-2.5 py-3 text-left transition",
                    mode === item.id
                      ? "border-lime-300/80 bg-lime-300/12"
                      : "border-white/8 bg-white/4"
                  )}
                >
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="mt-1 text-[11px] leading-snug text-zinc-400">{item.blurb}</p>
                </button>
              ))}
            </div>
          </section>

          {error && <p className="text-sm text-red-400">{error}</p>}

          <Button
            size="lg"
            disabled={busy}
            onClick={findDuel}
            className="h-14 rounded-2xl bg-lime-300 text-base font-bold text-zinc-950 hover:bg-lime-200"
          >
            <Swords className="size-4" />
            {busy ? "Joining…" : "Find a duel"}
          </Button>
          <p className="text-center text-xs text-zinc-500">
            60 seconds. Matched with a player from another country.
          </p>

          <section>
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">Live now</p>
            <div className="flex flex-wrap gap-2">
              {(arena?.countriesLive ?? ["IN", "KR", "BR", "JP", "NG", "US"]).map((code) => (
                <span
                  key={code}
                  className="inline-flex items-center gap-1 rounded-full border border-white/8 bg-white/4 px-2 py-1 text-xs text-zinc-300"
                >
                  <Flag code={code} className="text-sm" />
                  {COUNTRY_BY_CODE.get(code)?.city ?? code}
                </span>
              ))}
            </div>
          </section>

          <section className="pb-2">
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">Just played</p>
            <div className="space-y-2">
              {(arena?.feed ?? []).slice(0, 5).map((item) => (
                <p key={item.id} className="text-sm text-zinc-300">
                  <Flag code={item.winnerCountry} className="mr-1 text-base" />
                  <span className="font-medium text-white">{item.winnerName}</span>
                  <span className="text-zinc-500"> beat </span>
                  <Flag code={item.loserCountry} className="mr-1 text-base" />
                  {item.loserName}
                  <span className="ml-1 font-mono text-xs text-zinc-500">
                    {item.winnerScore}–{item.loserScore}
                  </span>
                </p>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === "board" && (
        <BoardTab board={arena?.board ?? []} you={profile} youRank={arena?.youRank ?? null} />
      )}
      {tab === "you" && <YouTab profile={profile} onSave={persist} />}

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-white/8 bg-zinc-950/90 backdrop-blur-md">
        <div className="mx-auto grid max-w-md grid-cols-3 px-2 pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-2">
          {(
            [
              ["play", "Play", Swords],
              ["board", "World", Globe2],
              ["you", "You", UserRound],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                "flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium",
                tab === id ? "text-lime-300" : "text-zinc-500"
              )}
            >
              <Icon className="size-5" />
              {label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

function Onboarding({
  profile,
  onSave,
}: {
  profile: Profile;
  onSave: (profile: Profile) => void;
}) {
  const [name, setName] = useState("");
  const [country, setCountry] = useState(profile.countryCode);
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.code.toLowerCase() === q
    );
  }, [query]);

  return (
    <main className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col px-5 py-8">
      <p className="font-heading text-3xl font-black tracking-tight text-lime-300">Calq</p>
      <h1 className="mt-6 text-3xl font-semibold tracking-tight">Play math with the world.</h1>
      <p className="mt-3 text-zinc-400">
        Sixty-second 1v1 duels against strangers from other countries. Speed counts. So does nerve.
      </p>
      <label className="mt-8 text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">
        What should opponents see?
      </label>
      <Input
        autoFocus
        value={name}
        maxLength={16}
        placeholder="Your name"
        onChange={(e) => setName(e.target.value)}
        className="mt-2 h-12 rounded-2xl border-white/10 bg-white/5 text-base"
      />
      <label className="mt-6 text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">
        Playing from
      </label>
      <Input
        value={query}
        placeholder="Search country"
        onChange={(e) => setQuery(e.target.value)}
        className="mt-2 h-11 rounded-2xl border-white/10 bg-white/5"
      />
      <div className="mt-3 grid min-h-0 flex-1 grid-cols-1 gap-1 overflow-auto pr-1">
        {filtered.map((c) => (
          <button
            key={c.code}
            type="button"
            onClick={() => setCountry(c.code)}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2 text-left",
              country === c.code ? "bg-lime-300/15 text-white" : "text-zinc-300"
            )}
          >
            <Flag code={c.code} />
            <span className="text-sm font-medium">{c.name}</span>
            <span className="ml-auto text-xs text-zinc-500">{c.city}</span>
          </button>
        ))}
      </div>
      <Button
        size="lg"
        className="mt-6 h-12 rounded-2xl bg-lime-300 font-bold text-zinc-950 hover:bg-lime-200"
        disabled={name.trim().length < 2}
        onClick={() =>
          onSave({
            ...profile,
            name: name.trim().slice(0, 16),
            countryCode: country,
            rating: profile.rating || START_RATING,
          })
        }
      >
        Enter the arena
      </Button>
    </main>
  );
}

function Searching({
  countries,
  onCancel,
}: {
  countries: string[];
  onCancel: () => void;
}) {
  const flags = countries.length ? countries : ["IN", "US", "KR", "BR", "JP", "NG", "DE", "MX"];
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => n + 1), 700);
    return () => clearInterval(id);
  }, []);
  const current = flags[i % flags.length]!;
  const country = COUNTRY_BY_CODE.get(current);

  return (
    <main className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col items-center px-5 py-10">
      <div className="relative mt-10 flex size-48 items-center justify-center">
        <div className="absolute inset-0 rounded-full border border-lime-300/20" />
        <div className="absolute inset-4 animate-spin rounded-full border border-dashed border-lime-300/40 [animation-duration:8s]" />
        <div className="absolute inset-0 animate-pulse rounded-full bg-lime-300/8" />
        {flags.slice(0, 8).map((code, index) => {
          const angle = (index / 8) * Math.PI * 2;
          return (
            <span
              key={code + index}
              className="absolute text-2xl"
              style={{
                left: `calc(50% + ${Math.cos(angle) * 84}px)`,
                top: `calc(50% + ${Math.sin(angle) * 84}px)`,
                transform: "translate(-50%, -50%)",
              }}
            >
              <Flag code={code} />
            </span>
          );
        })}
        <Globe2 className="size-10 text-lime-300" />
      </div>
      <h1 className="mt-10 text-2xl font-semibold tracking-tight">Scanning the world</h1>
      <p className="mt-2 text-zinc-400">
        Looking in {country?.city ?? "the arena"}…
      </p>
      <p className="mt-6 text-sm text-zinc-500">Matching you with a stranger from another country.</p>
      <Button variant="ghost" className="mt-10 text-zinc-400" onClick={onCancel}>
        Cancel
      </Button>
    </main>
  );
}

function DuelScreen({
  duel,
  now,
  fetchedAt,
  draft,
  flash,
  onKey,
  onSubmit,
  onLeave,
  onRematch,
}: {
  duel: DuelView;
  now: number;
  fetchedAt: number;
  draft: string;
  flash: "ok" | "bad" | null;
  onKey: (key: string) => void;
  onSubmit: () => void;
  onLeave: () => void;
  onRematch: () => void;
}) {
  const skew = now && fetchedAt ? now - fetchedAt : 0;
  const remainMs = Math.max(0, duel.endsAt - duel.serverNow - skew);
  const toStart = duel.startsAt - duel.serverNow - skew;
  const seconds = Math.ceil(remainMs / 1000);
  const count = Math.ceil(toStart / 1000);
  const maxScore = Math.max(8, duel.you.score, duel.opponent.score);

  if (duel.status === "finished" && duel.result) {
    const { result } = duel;
    const title =
      result.outcome === "win" ? "You take it" : result.outcome === "draw" ? "Dead heat" : "They got there first";
    return (
      <main className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col px-5 py-8">
        <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
          {result.reason === "forfeit" ? "Forfeit" : "Time"}
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">{title}</h1>
        <div className="mt-8 grid grid-cols-2 gap-3">
          <ResultCard
            label="You"
            name={duel.you.name}
            country={duel.you.countryCode}
            score={result.yourScore}
            highlight
          />
          <ResultCard
            label="Opponent"
            name={duel.opponent.name}
            country={duel.opponent.countryCode}
            score={result.opponentScore}
          />
        </div>
        <p className="mt-6 text-center font-mono text-lg">
          <span className={result.ratingDelta >= 0 ? "text-lime-300" : "text-red-400"}>
            {result.ratingDelta >= 0 ? "+" : ""}
            {result.ratingDelta}
          </span>
          <span className="text-zinc-500"> · </span>
          {result.yourRating} rating
        </p>
        <p className="mt-1 text-center text-sm text-zinc-500">
          {Math.round(result.accuracy * 100)}% accurate · {duel.opponent.countryName}
        </p>
        <Button
          size="lg"
          className="mt-8 h-12 rounded-2xl bg-lime-300 font-bold text-zinc-950 hover:bg-lime-200"
          onClick={onRematch}
        >
          Find another
        </Button>
        <Button variant="ghost" className="mt-2 text-zinc-400" onClick={onLeave}>
          Back to arena
        </Button>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col px-4 pb-4 pt-5">
      <div className="flex items-center justify-between gap-3">
        <PlayerMini player={duel.you} align="left" />
        <div className="text-center">
          <p className="font-mono text-2xl font-semibold tabular-nums text-lime-300">
            {duel.status === "countdown" ? "1:00" : formatClock(seconds)}
          </p>
          <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-500">{duel.mode}</p>
        </div>
        <PlayerMini player={duel.opponent} align="right" />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Bar value={duel.you.score / maxScore} className="bg-lime-300" />
        <Bar value={duel.opponent.score / maxScore} className="ml-auto bg-sky-400" />
      </div>
      <div className="mt-1 flex justify-between font-mono text-xl font-semibold tabular-nums">
        <span className="text-lime-300">{duel.you.score}</span>
        <span className="text-sky-300">{duel.opponent.score}</span>
      </div>

      <div className="relative flex flex-1 flex-col items-center justify-center">
        {duel.status === "countdown" ? (
          <p className="font-heading text-8xl font-black text-lime-300">
            {count > 0 ? count : "GO"}
          </p>
        ) : (
          <>
            <p
              className={cn(
                "font-mono text-5xl font-bold tracking-tight sm:text-6xl",
                flash === "bad" && "animate-shake text-red-400"
              )}
            >
              {duel.question ? (
                <>
                  {duel.question.left} {duel.question.op} {duel.question.right}
                </>
              ) : (
                "…"
              )}
            </p>
            <p
              className={cn(
                "mt-6 min-h-10 font-mono text-3xl tabular-nums",
                flash === "bad" ? "text-red-400" : "text-white"
              )}
            >
              {draft || <span className="text-zinc-600">answer</span>}
            </p>
            <p className="mt-2 h-5 text-sm font-medium">
              {flash === "ok" && <span className="text-lime-300">Correct</span>}
              {flash === "bad" && <span className="text-red-400">Miss — 0.5s</span>}
            </p>
          </>
        )}
      </div>

      <Keypad
        onKey={onKey}
        onSubmit={onSubmit}
        disabled={duel.status !== "playing"}
      />
      <button type="button" onClick={onLeave} className="mt-3 text-center text-xs text-zinc-500">
        Leave duel
      </button>
    </main>
  );
}

function PlayerMini({
  player,
  align,
}: {
  player: DuelView["you"] | DuelView["opponent"];
  align: "left" | "right";
}) {
  return (
    <div className={cn("min-w-0 flex-1", align === "right" && "text-right")}>
      <p className="truncate text-sm font-semibold">
        <Flag code={player.countryCode} className="mr-1 text-base" />
        {player.name}
      </p>
      <p className="text-[11px] text-zinc-500">
        {player.city} · {player.rating}
      </p>
    </div>
  );
}

function Bar({ value, className }: { value: number; className?: string }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
      <div
        className={cn("h-full rounded-full transition-all", className)}
        style={{ width: `${Math.max(6, Math.min(100, value * 100))}%` }}
      />
    </div>
  );
}

function ResultCard({
  label,
  name,
  country,
  score,
  highlight,
}: {
  label: string;
  name: string;
  country: string;
  score: number;
  highlight?: boolean;
}) {
  return (
    <div className={cn("rounded-3xl border p-4", highlight ? "border-lime-300/40 bg-lime-300/10" : "border-white/8 bg-white/4")}>
      <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-500">{label}</p>
      <p className="mt-2 truncate text-sm font-medium">
        <Flag code={country} className="mr-1" />
        {name}
      </p>
      <p className="mt-3 font-mono text-4xl font-bold">{score}</p>
    </div>
  );
}

function BoardTab({
  board,
  you,
  youRank,
}: {
  board: BoardRow[];
  you: Profile;
  youRank: number | null;
}) {
  const onBoard = board.some((row) => row.name === you.name && row.countryCode === you.countryCode);
  return (
    <section className="pb-4">
      <div className="mb-4 flex items-center gap-2">
        <Trophy className="size-4 text-lime-300" />
        <h2 className="text-lg font-semibold">World board</h2>
      </div>
      <div className="space-y-1">
        {board.map((row) => {
          const mine = row.name === you.name && row.countryCode === you.countryCode;
          return (
            <div
              key={`${row.rank}-${row.name}`}
              className={cn(
                "flex items-center gap-3 rounded-2xl px-3 py-2.5",
                mine ? "bg-lime-300/12" : "bg-white/3"
              )}
            >
              <span className="w-6 font-mono text-sm text-zinc-500">{row.rank}</span>
              <Flag code={row.countryCode} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{row.name}</p>
                <p className="text-[11px] text-zinc-500">{row.countryName}</p>
              </div>
              <span className="font-mono text-sm">{row.rating}</span>
            </div>
          );
        })}
        {board.length === 0 && <p className="text-sm text-zinc-500">Board is warming up…</p>}
      </div>
      {!onBoard && youRank && (
        <div className="mt-3 flex items-center gap-3 rounded-2xl bg-lime-300/12 px-3 py-2.5">
          <span className="w-6 font-mono text-sm text-zinc-500">{youRank}</span>
          <Flag code={you.countryCode} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{you.name}</p>
            <p className="text-[11px] text-zinc-500">You · keep winning to break the top 20</p>
          </div>
          <span className="font-mono text-sm">{you.rating}</span>
        </div>
      )}
    </section>
  );
}

function YouTab({
  profile,
  onSave,
}: {
  profile: Profile;
  onSave: (profile: Profile) => void;
}) {
  const rank = rankFor(profile.rating);
  const played = profile.wins + profile.losses + profile.draws;
  const [name, setName] = useState(profile.name);
  const country = COUNTRY_BY_CODE.get(profile.countryCode);

  return (
    <section className="space-y-5">
      <div className="rounded-3xl border border-white/8 bg-white/4 p-5">
        <div className="flex items-center gap-3">
          <Flag code={profile.countryCode} className="text-4xl" />
          <div>
            <p className="text-xl font-semibold">{profile.name}</p>
            <p className="text-sm text-zinc-400">
              {country?.name} · <span style={{ color: rank.color }}>{rank.name}</span>
            </p>
          </div>
        </div>
        <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
          <Stat label="Rating" value={String(profile.rating)} />
          <Stat label="Wins" value={String(profile.wins)} />
          <Stat label="Streak" value={`${profile.streak}d`} />
        </dl>
        <p className="mt-3 text-center text-xs text-zinc-500">
          {played} duels · {profile.solved} solved · best streak {profile.bestStreak}d
        </p>
      </div>
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">Name</p>
        <div className="flex gap-2">
          <Input
            value={name}
            maxLength={16}
            onChange={(e) => setName(e.target.value)}
            className="h-11 rounded-2xl border-white/10 bg-white/5"
          />
          <Button
            onClick={() => name.trim().length >= 2 && onSave({ ...profile, name: name.trim() })}
            className="h-11 rounded-2xl bg-lime-300 font-semibold text-zinc-950 hover:bg-lime-200"
          >
            Save
          </Button>
        </div>
      </div>
      <div>
        <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-zinc-500">Recent duels</p>
        {profile.history.length === 0 && (
          <p className="text-sm text-zinc-500">Win one and it lands here.</p>
        )}
        <div className="space-y-2">
          {profile.history.map((match) => (
            <div key={match.at} className="flex items-center gap-3 rounded-2xl bg-white/3 px-3 py-2">
              <Flag code={match.countryCode} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">{match.opponent}</p>
                <p className="text-[11px] uppercase tracking-wide text-zinc-500">{match.mode}</p>
              </div>
              <span className="font-mono text-sm">
                {match.you}–{match.them}
              </span>
              <span className={cn("w-10 text-right font-mono text-xs", match.delta >= 0 ? "text-lime-300" : "text-red-400")}>
                {match.delta >= 0 ? "+" : ""}
                {match.delta}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-black/20 px-2 py-3">
      <p className="text-[10px] uppercase tracking-[0.16em] text-zinc-500">{label}</p>
      <p className="mt-1 font-mono text-lg font-semibold">{value}</p>
    </div>
  );
}

function formatClock(total: number) {
  const s = Math.max(0, total);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

function isYesterday(last: string, today: string) {
  const [y, m, d] = last.split("-").map(Number);
  const date = new Date(Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1));
  date.setUTCDate(date.getUTCDate() + 1);
  const next = date.toISOString().slice(0, 10);
  return next === today;
}
