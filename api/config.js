const crypto = require("node:crypto");
const DB_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const DB_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
async function redis(cmds) {
  if (!DB_URL || !DB_TOKEN) throw new Error("Database is not connected");
  const r = await fetch(DB_URL + "/pipeline", { method: "POST", headers: { Authorization: "Bearer " + DB_TOKEN, "Content-Type": "application/json" }, body: JSON.stringify(cmds) });
  if (!r.ok) throw new Error("db " + r.status);
  return (await r.json()).map((x) => x.result);
}
const body = (req) => { let b = req.body; if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = null; } } return b || {}; };
const MODES = ["normal", "low", "rare"];

module.exports = async (req, res) => {
  try {
    if (req.method === "POST") {
      const pw = Buffer.from(process.env.ADMIN_PASSWORD || "");
      const got = Buffer.from(String(req.headers["x-admin-key"] || ""));
      if (!pw.length || got.length !== pw.length || !crypto.timingSafeEqual(got, pw)) return res.status(401).send("Unauthorized");
      const m = body(req).crash;
      if (!MODES.includes(m)) return res.status(400).send("bad");
      await redis([["SET", "cfg:crash", m]]);
      return res.status(200).json({ crash: m });
    }
    const v = (await redis([["GET", "cfg:crash"]]))[0];
    res.setHeader("Cache-Control", "public, s-maxage=30, stale-while-revalidate=60");
    res.status(200).json({ crash: MODES.includes(v) ? v : "normal" });
  } catch (e) { console.error("config:", e); res.status(200).json({ crash: "normal" }); }
};
