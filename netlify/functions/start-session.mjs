import { json } from "./_shared.mjs";

export default async (request, context) => {
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const sessionToken = crypto.randomUUID();
  return json({ sessionToken });
};
