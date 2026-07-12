import { db, json, bodyOf, identityUser, safeText, deviceFrom, allowedEvents } from "./_shared.mjs";

export default async (request, context) => {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const body = await bodyOf(request);
  const eventName = safeText(body.event, 40);
  if (!allowedEvents.has(eventName)) return json({ error: "Invalid event" }, 400);

  const user = identityUser(context);
  const playerId = safeText(user?.sub || body.playerId, 180) || null;
  const alias = safeText(user?.user_metadata?.display_name || body.alias, 80) || null;
  const country = safeText(context?.geo?.country?.code || body.country, 8) || null;
  const metadata = body.metadata && typeof body.metadata === "object" ? body.metadata : {};

  await db.sql`INSERT INTO game_events
    (event_name, session_id, player_id, alias, stage, round_number, score,
     duration_seconds, device, country, metadata)
    VALUES (${eventName}, ${safeText(body.sessionId, 120) || null}, ${playerId}, ${alias},
      ${safeText(body.stage, 60) || null}, ${Number.isFinite(body.round) ? body.round : null},
      ${Number.isFinite(body.score) ? Math.round(body.score) : null},
      ${Number.isFinite(body.durationSeconds) ? Math.round(body.durationSeconds) : null},
      ${deviceFrom(body.device)}, ${country}, ${JSON.stringify(metadata)})`;

  return json({ ok: true });
};
