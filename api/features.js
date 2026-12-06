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
const FEATS = ["solitaire", "chess"];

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
        FEATS.forEach((n) => { if (MODES.includes(b[n])) cmds.push(["SET", "feat:" + n, b[n]]); });
        if (Array.isArray(b.testers)) {
          const list = b.testers.map((e) => String(e).trim().toLowerCase()).filter((e) => /^\S+@\S+$/.test(e)).slice(0, 200);
          cmds.push(["DEL", "feat:testers"]);
          if (list.length) cmds.push(["SADD", "feat:testers", ...list]);
        }
        if (cmds.length) await redis(cmds);
      }
      const [a, c, t] = await redis([["GET", "feat:solitaire"], ["GET", "feat:chess"], ["SMEMBERS", "feat:testers"]]);
      return res.status(200).json({ solitaire: MODES.includes(a) ? a : "off", chess: MODES.includes(c) ? c : "off", testers: t || [] });
    }
    const modes = await redis(FEATS.map((n) => ["GET", "feat:" + n]));
    const out = {};
    let isTester = null;
    for (let k = 0; k < FEATS.length; k++) {
      const m = modes[k];
      if (m === "all") out[FEATS[k]] = true;
      else if (m === "testers") {
        if (isTester === null) {
          isTester = false;
          const w = await who(req);
          if (w && w.verified && w.email) isTester = (await redis([["SISMEMBER", "feat:testers", w.email.toLowerCase()]]))[0] === 1;
        }
        out[FEATS[k]] = isTester;
      } else out[FEATS[k]] = false;
    }
    return res.status(200).json(out);
  } catch (e) { console.error("features:", e); res.status(200).json({ solitaire: false, chess: false }); }
};
