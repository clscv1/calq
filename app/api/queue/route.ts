import { allowMutation, forbidden, readJson } from "@/lib/csrf";
import {
  sanitizeCountry,
  sanitizeMode,
  sanitizeName,
  sanitizeRating,
  sanitizeToken,
} from "@/lib/sanitize";
import { cancelQueue, joinQueue, pollQueue } from "@/lib/store";

type JoinBody = {
  token?: unknown;
  name?: unknown;
  countryCode?: unknown;
  rating?: unknown;
  mode?: unknown;
};

export async function POST(request: Request) {
  if (!allowMutation(request)) return forbidden();
  const body = await readJson<JoinBody>(request);
  if (!body) return Response.json({ error: "Invalid body" }, { status: 400 });
  const token = sanitizeToken(body.token);
  const name = sanitizeName(body.name);
  const country = sanitizeCountry(body.countryCode);
  const mode = sanitizeMode(body.mode);
  if (!token || !name || !country || !mode) {
    return Response.json({ error: "Check your name, country, and mode." }, { status: 400 });
  }
  const result = joinQueue({
    token,
    name,
    countryCode: country.code,
    rating: sanitizeRating(body.rating),
    mode,
  });
  return Response.json(result);
}

export async function GET(request: Request) {
  const token = sanitizeToken(new URL(request.url).searchParams.get("token"));
  if (!token) return Response.json({ error: "Missing token" }, { status: 400 });
  return Response.json(pollQueue(token));
}

export async function DELETE(request: Request) {
  if (!allowMutation(request)) return forbidden();
  const token = sanitizeToken(new URL(request.url).searchParams.get("token"));
  if (!token) return Response.json({ error: "Missing token" }, { status: 400 });
  return Response.json(cancelQueue(token));
}
