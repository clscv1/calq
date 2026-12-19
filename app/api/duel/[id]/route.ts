import { allowMutation, forbidden, readJson } from "@/lib/csrf";
import { sanitizeAnswer, sanitizeToken } from "@/lib/sanitize";
import { forfeitDuel, getDuel, submitAnswer } from "@/lib/store";

type Params = { params: Promise<{ id: string }> };

function duelId(raw: string) {
  if (!/^duel_[a-zA-Z0-9]{8,20}$/.test(raw)) return null;
  return raw;
}

export async function GET(request: Request, { params }: Params) {
  const { id: raw } = await params;
  const id = duelId(raw);
  const token = sanitizeToken(new URL(request.url).searchParams.get("token"));
  if (!id || !token) return Response.json({ error: "Not found" }, { status: 404 });
  const view = getDuel(id, token);
  if (!view) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(view);
}

export async function POST(request: Request, { params }: Params) {
  if (!allowMutation(request)) return forbidden();
  const { id: raw } = await params;
  const id = duelId(raw);
  if (!id) return Response.json({ error: "Not found" }, { status: 404 });
  const body = await readJson<{ token?: unknown; answer?: unknown; forfeit?: unknown }>(request);
  if (!body) return Response.json({ error: "Invalid body" }, { status: 400 });
  const token = sanitizeToken(body.token);
  if (!token) return Response.json({ error: "Not found" }, { status: 404 });

  if (body.forfeit === true) {
    const view = forfeitDuel(id, token);
    if (!view) return Response.json({ error: "Not found" }, { status: 404 });
    return Response.json(view);
  }

  const answer = sanitizeAnswer(body.answer);
  if (answer === null) {
    return Response.json({ error: "Enter a number." }, { status: 400 });
  }
  const result = submitAnswer(id, token, answer);
  if ("error" in result) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(result);
}
