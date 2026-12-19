"use client";

export default function ErrorView({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="text-lg font-semibold">The arena hiccuped.</p>
      <p className="text-sm text-zinc-400">Try again in a moment.</p>
      <button
        type="button"
        onClick={reset}
        className="rounded-xl bg-lime-300 px-4 py-2 text-sm font-semibold text-zinc-950"
      >
        Retry
      </button>
    </main>
  );
}
