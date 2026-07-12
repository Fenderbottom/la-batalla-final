import { db, json } from "./_shared.mjs";

export default async request => {
  if (request.method !== "GET") return json({ error: "Method not allowed" }, 405);
  const scores = await db.sql`SELECT alias, level_name AS level, score, created_at
    FROM game_scores ORDER BY score DESC, created_at ASC LIMIT 20`;
  return json({ scores });
};
