import { Delete, Minus } from "lucide-react";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "-", "0", "del"] as const;

export function Keypad({
  onKey,
  onSubmit,
  disabled,
}: {
  onKey: (key: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {KEYS.map((key) => (
        <button
          key={key}
          type="button"
          disabled={disabled}
          onPointerDown={(event) => {
            event.preventDefault();
            onKey(key === "del" ? "back" : key);
          }}
          className="flex h-14 items-center justify-center rounded-2xl border border-white/8 bg-white/6 text-2xl font-semibold text-white active:scale-95 disabled:opacity-40"
        >
          {key === "del" ? (
            <Delete className="size-6" />
          ) : key === "-" ? (
            <Minus className="size-6" />
          ) : (
            key
          )}
        </button>
      ))}
      <button
        type="button"
        disabled={disabled}
        onPointerDown={(event) => {
          event.preventDefault();
          onSubmit();
        }}
        className="col-span-3 flex h-14 items-center justify-center rounded-2xl bg-lime-300 text-base font-bold tracking-wide text-zinc-950 active:scale-[0.99] disabled:opacity-40"
      >
        Send
      </button>
    </div>
  );
}
