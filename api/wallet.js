const DB_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const DB_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
async function redis(cmds) {
  if (!DB_URL || !DB_TOKEN) throw new Error("Database is not connected");
  const r = await fetch(DB_URL + "/pipeline", { method: "POST", headers: { Authorization: "Bearer " + DB_TOKEN, "Content-Type": "application/json" }, body: JSON.stringify(cmds) });
  if (!r.ok) throw new Error("db " + r.status);
  return (await r.json()).map((x) => x.result);
}
const body = (req) => { let b = req.body; if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = null; } } return b || {}; };
const FB_KEY = process.env.FIREBASE_API_KEY || "AIzaSyDgVJGyAp8y6eTrhSDga0Esis53Ar-gSLQ"; // public web key

async function userId(req) {
  const a = String(req.headers.authorization || "");
  const t = a.startsWith("Bearer ") ? a.slice(7) : "";
  if (!t) return null;
  const r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + FB_KEY, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: t }),
  });
  if (!r.ok) return null;
  const j = await r.json();
  return (j.users && j.users[0] && j.users[0].localId) || null;
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    const uid = await userId(req);
    if (!uid) return res.status(401).json({ error: "Sign in first" });
    const key = "u:" + uid;
    if (req.method === "POST") {
      const bal = Math.floor(Number(body(req).bal));
      if (!Number.isFinite(bal) || bal < 0 || bal > 1e8) return res.status(400).json({ error: "bad" });
      await redis([["HSET", key, "bal", bal], ["SADD", "players", uid]]);
      return res.status(200).json({ ok: true });
    }
    const v = (await redis([["HGET", key, "bal"]]))[0];
    res.status(200).json({ bal: v === null || v === undefined ? null : Number(v) });
  } catch (e) { console.error("wallet:", e); res.status(500).json({ error: "error" }); }
};
