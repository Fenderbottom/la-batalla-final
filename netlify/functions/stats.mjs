import { db, json } from "./_shared.mjs";

export default async (request, context) => {
  if (request.method !== "GET") return json({ error: "Method not allowed" }, 405);
  const token = request.headers.get("x-admin-token") || "";
  if (!process.env.ADMIN_DASHBOARD_TOKEN || token !== process.env.ADMIN_DASHBOARD_TOKEN) {
    return json({ error: "Forbidden" }, 403);
  }

  const [summary] = await db.sql`SELECT
    COUNT(*) FILTER (WHERE event_name = 'game_start')::int AS games_started,
    COUNT(*) FILTER (WHERE event_name = 'game_over')::int AS games_finished,
    COUNT(DISTINCT NULLIF(COALESCE(player_id, alias), ''))::int AS players_seen,
    COALESCE(AVG(score) FILTER (WHERE event_name = 'score_submitted'), 0)::float AS average_score,
    COUNT(*) FILTER (WHERE event_name = 'game_abandoned')::int AS abandonments
    FROM game_events`;
  const levels = await db.sql`SELECT stage AS level, COUNT(*)::int AS starts
    FROM game_events WHERE event_name = 'round_start' GROUP BY stage ORDER BY starts DESC`;
  const devices = await db.sql`SELECT device, COUNT(*)::int AS total
    FROM game_events WHERE event_name = 'game_start' GROUP BY device ORDER BY total DESC`;
  const countries = await db.sql`SELECT country, COUNT(*)::int AS total
    FROM game_events WHERE event_name = 'game_start' AND country IS NOT NULL
    GROUP BY country ORDER BY total DESC LIMIT 20`;
  return json({ summary, levels, devices, countries });
};
