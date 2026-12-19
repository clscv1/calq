import { flagEmoji } from "@/lib/countries";

export function Flag({
  code,
  className = "text-xl leading-none",
}: {
  code: string;
  className?: string;
}) {
  return (
    <span className={className} aria-hidden>
      {flagEmoji(code)}
    </span>
  );
}
