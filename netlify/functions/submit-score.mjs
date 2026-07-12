import { db, json, bodyOf, identityUser, safeText } from "./_shared.mjs";

export default async (request, context) => {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const body = await bodyOf(request);
  const user = identityUser(context);
  const playerId = safeText(user?.sub || body.playerId, 180) || null;
  const alias = safeText(user?.user_metadata?.display_name || body.alias, 80) || "Jugador";
  const level = safeText(body.level, 60) || "Gusano";
  const score = Math.max(0, Math.round(Number(body.score) || 0));
  const duration = Number.isFinite(body.durationSeconds) ? Math.round(body.durationSeconds) : null;
  const sessionId = safeText(body.sessionToken, 120) || null;
  const completed = Boolean(body.completed);

  await db.sql`INSERT INTO game_scores
    (session_id, player_id, alias, level_name, score, completed, duration_seconds)
    VALUES (${sessionId}, ${playerId}, ${alias}, ${level}, ${score}, ${completed}, ${duration})`;
  await db.sql`INSERT INTO game_events
    (event_name, session_id, player_id, alias, stage, score, duration_seconds)
    VALUES ('score_submitted', ${sessionId}, ${playerId}, ${alias}, ${level}, ${score}, ${duration})`;
  return json({ ok: true });
};
