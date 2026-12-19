import { COUNTRY_BY_CODE } from "@/lib/countries";
import type { Mode } from "@/lib/types";

const MODES: Mode[] = ["lightning", "mixed", "expert"];

export function sanitizeName(raw: unknown) {
  if (typeof raw !== "string") return null;
  const cleaned = raw.replace(/[^\p{L}\p{N} .'-]/gu, "").replace(/\s+/g, " ").trim();
  if (cleaned.length < 2 || cleaned.length > 16) return null;
  return cleaned;
}

export function sanitizeCountry(raw: unknown) {
  if (typeof raw !== "string") return null;
  const country = COUNTRY_BY_CODE.get(raw.toUpperCase());
  return country ?? null;
}

export function sanitizeMode(raw: unknown): Mode | null {
  if (typeof raw !== "string") return null;
  return MODES.includes(raw as Mode) ? (raw as Mode) : null;
}

export function sanitizeRating(raw: unknown) {
  if (typeof raw !== "number" || !Number.isFinite(raw)) return 1200;
  return Math.max(100, Math.min(3000, Math.round(raw)));
}

export function sanitizeAnswer(raw: unknown) {
  if (typeof raw !== "string" && typeof raw !== "number") return null;
  const text = String(raw).trim();
  if (!/^-?\d{1,8}$/.test(text)) return null;
  const value = Number(text);
  if (!Number.isFinite(value)) return null;
  return value;
}

export function sanitizeToken(raw: unknown) {
  if (typeof raw !== "string") return null;
  if (!/^[a-zA-Z0-9_-]{8,64}$/.test(raw)) return null;
  return raw;
}
