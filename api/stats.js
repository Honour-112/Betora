const crypto = require("node:crypto");
const DB_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const DB_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
async function redis(cmds) {
  if (!DB_URL || !DB_TOKEN) throw new Error("Database is not connected");
  const r = await fetch(DB_URL + "/pipeline", {
    method: "POST",
    headers: { Authorization: "Bearer " + DB_TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify(cmds),
  });
  if (!r.ok) throw new Error("db " + r.status);
  return (await r.json()).map((x) => x.result);
}

module.exports = async (req, res) => {
  const pw = Buffer.from(process.env.ADMIN_PASSWORD || "");
  const got = Buffer.from(String(req.headers["x-admin-key"] || ""));
  if (!pw.length || got.length !== pw.length || !crypto.timingSafeEqual(got, pw)) return res.status(401).send("Unauthorized");

  const list = [];
  for (let i = 29; i >= 0; i--) list.push(new Date(Date.now() - i * 864e5).toISOString().slice(0, 10));
  const cmds = [];
  list.forEach((d) => cmds.push(["SCARD", "v:" + d], ["HGETALL", "g:" + d]));
  try {
    const out = await redis(cmds);
    const days = [];
    list.forEach((day, i) => {
      let h = out[i * 2 + 1] || [];
      if (Array.isArray(h)) { const o = {}; for (let k = 0; k < h.length; k += 2) o[h[k]] = +h[k + 1]; h = o; }
      const games = {};
      for (const key in h) {
        const [g, f] = key.split(":");
        if (!f) continue;
        (games[g] || (games[g] = { opens: 0, rounds: 0, wagered: 0, returned: 0 }))[f] = Number(h[key]) || 0;
      }
      days.push({ day, visitors: Number(out[i * 2]) || 0, topups: Number(h.topups) || 0, games });
    });
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({ days: days.filter((d) => d.visitors || Object.keys(d.games).length || d.topups) });
  } catch (e) { console.error("stats:", e); res.status(500).send("error"); }
};
