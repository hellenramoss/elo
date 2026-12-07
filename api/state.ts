import type { VercelRequest, VercelResponse } from "@vercel/node";
import { neon } from "@neondatabase/serverless";
import { userFromToken } from "../server/identity.js";
import { snapshotSchema } from "../src/snapshot.js";
function database() {
  return neon(process.env.DATABASE_URL!, {
    fullResults: true,
    fetchOptions: { signal: AbortSignal.timeout(10000) },
  });
}
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (!["GET", "PUT"].includes(req.method || "")) {
    res.setHeader("Allow", "GET, PUT");
    return res.status(405).json({ error: "method_not_allowed" });
  }
  if (!process.env.DATABASE_URL || !process.env.NEON_AUTH_BASE_URL)
    return res.status(503).json({ error: "not_configured" });
  const user = await userFromToken(
    req.headers.authorization,
    process.env.NEON_AUTH_BASE_URL,
  );
  if (!user) return res.status(401).json({ error: "unauthorized" });
  try {
    if (req.method === "GET") {
      const result = await database().query(
        "SELECT document, revision, updated_at FROM public.elo_account_state WHERE user_id = $1",
        [user],
      );
      const row = result.rows[0];
      const snapshot = row ? snapshotSchema.safeParse(row.document) : null;
      if (snapshot && !snapshot.success)
        return res.status(503).json({ error: "incompatible_snapshot" });
      return res.status(200).json({
        store: snapshot?.success ? snapshot.data : null,
        revision: row?.revision ?? 0,
        updatedAt: row?.updated_at ?? null,
      });
    }
    if (
      !String(req.headers["content-type"] || "").startsWith("application/json")
    )
      return res.status(415).json({ error: "json_required" });
    if (
      Buffer.byteLength(JSON.stringify(req.body ?? null), "utf8") >
      1024 * 1024
    )
      return res.status(413).json({ error: "snapshot_too_large" });
    const parsed = snapshotSchema.safeParse(req.body);
    if (!parsed.success)
      return res.status(400).json({ error: "invalid_snapshot" });
    const match = req.headers["if-match"];
    if (typeof match !== "string" || !/^\d{1,9}$/.test(match))
      return res.status(428).json({ error: "revision_required" });
    const revision = Number(match);
    const result =
      revision === 0
        ? await database().query(
            "INSERT INTO public.elo_account_state (user_id, document) VALUES ($1,$2::jsonb) ON CONFLICT (user_id) DO NOTHING RETURNING revision, updated_at",
            [user, JSON.stringify(parsed.data)],
          )
        : await database().query(
            "UPDATE public.elo_account_state SET document=$2::jsonb,revision=revision+1,updated_at=now() WHERE user_id=$1 AND revision=$3 RETURNING revision,updated_at",
            [user, JSON.stringify(parsed.data), revision],
          );
    if (!result.rowCount)
      return res.status(409).json({ error: "revision_conflict" });
    return res.status(200).json({
      revision: result.rows[0].revision,
      updatedAt: result.rows[0].updated_at,
    });
  } catch {
    return res.status(503).json({ error: "temporarily_unavailable" });
  }
}
