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
const FB_KEY = process.env.FIREBASE_API_KEY || "AIzaSyDgVJGyAp8y6eTrhSDga0Esis53Ar-gSLQ"; // public web key
const MODES = ["off", "testers", "all"];

function adminOk(req) {
  const pw = Buffer.from(process.env.ADMIN_PASSWORD || "");
  const got = Buffer.from(String(req.headers["x-admin-key"] || ""));
  return pw.length && got.length === pw.length && crypto.timingSafeEqual(got, pw);
}
async function who(req) {
  const a = String(req.headers.authorization || "");
  const t = a.startsWith("Bearer ") ? a.slice(7) : "";
  if (!t) return null;
  const r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + FB_KEY, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: t }),
  });
  if (!r.ok) return null;
  const u = ((await r.json()).users || [])[0];
  return u ? { email: u.email, verified: !!u.emailVerified } : null;
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "POST" || req.headers["x-admin-key"] !== undefined) {
      if (!adminOk(req)) return res.status(401).send("Unauthorized");
      if (req.method === "POST") {
        const b = body(req), cmds = [];
        if (MODES.includes(b.solitaire)) cmds.push(["SET", "feat:solitaire", b.solitaire]);
        if (Array.isArray(b.testers)) {
          const list = b.testers.map((e) => String(e).trim().toLowerCase()).filter((e) => /^\S+@\S+$/.test(e)).slice(0, 200);
          cmds.push(["DEL", "feat:testers"]);
          if (list.length) cmds.push(["SADD", "feat:testers", ...list]);
        }
        if (cmds.length) await redis(cmds);
      }
      const [m, t] = await redis([["GET", "feat:solitaire"], ["SMEMBERS", "feat:testers"]]);
      return res.status(200).json({ solitaire: MODES.includes(m) ? m : "off", testers: t || [] });
    }
    const m = (await redis([["GET", "feat:solitaire"]]))[0];
    if (m === "all") return res.status(200).json({ solitaire: true });
    if (m === "testers") {
      const w = await who(req);
      if (w && w.verified && w.email) {
        const is = (await redis([["SISMEMBER", "feat:testers", w.email.toLowerCase()]]))[0];
        return res.status(200).json({ solitaire: is === 1 });
      }
    }
    res.status(200).json({ solitaire: false });
  } catch (e) { console.error("features:", e); res.status(200).json({ solitaire: false }); }
};
