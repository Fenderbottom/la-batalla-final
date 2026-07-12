import { getDatabase } from "@netlify/database";

export const db = getDatabase();

export const json = (payload, status = 200) => new Response(JSON.stringify(payload), {
  status,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
});

export const bodyOf = async request => {
  try { return await request.json(); } catch (_) { return {}; }
};

export const identityUser = context => context?.clientContext?.user || null;

export const safeText = (value, max = 120) => String(value ?? "").trim().slice(0, max);

export const deviceFrom = value => {
  const device = safeText(value, 20).toLowerCase();
  return ["mobile", "tablet", "desktop"].includes(device) ? device : "unknown";
};

export const allowedEvents = new Set([
  "game_start", "round_start", "game_over", "score_submitted",
  "game_abandoned", "game_heartbeat", "player_registered"
]);
