const { computeHouseTodayAndCheckAlert } = require("./_shared");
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
const GAMES = ["crash", "mines", "bottle", "dice", "coin", "solitaire", "chess", "lobby"];
const KEEP = 60 * 60 * 24 * 40;

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(200).send("ok");
  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = null; } }
  const sid = String((b && b.sid) || "").slice(0, 40);
  if (!sid || !Array.isArray(b.ev)) return res.status(400).send("bad");

  const day = new Date().toISOString().slice(0, 10);
  const vk = "v:" + day, gk = "g:" + day;
  const cmds = [["SADD", vk, sid], ["EXPIRE", vk, KEEP]];
  const agg = {};
  let topups = 0;
  for (const e of b.ev.slice(0, 50)) {
    const g = GAMES.includes(e.g) ? e.g : "lobby";
    const x = agg[g] || (agg[g] = { opens: 0, rounds: 0, wagered: 0, returned: 0 });
    if (e.t === "open") x.opens++;
    else if (e.t === "topup") topups++;
    else if (e.t === "bal" && Number.isFinite(e.d) && Math.abs(e.d) < 1e7) {
      if (e.d < 0) { x.rounds++; x.wagered -= e.d; } else x.returned += e.d;
    }
  }
  for (const g in agg) for (const f in agg[g]) if (agg[g][f]) cmds.push(["HINCRBY", gk, g + ":" + f, Math.round(agg[g][f])]);
  if (topups) cmds.push(["HINCRBY", gk, "topups", topups]);
  cmds.push(["EXPIRE", gk, KEEP]);
  try { await redis(cmds); await computeHouseTodayAndCheckAlert(); res.status(200).send("ok"); }
  catch (e) { console.error("track:", e); res.status(500).send("error"); }
};
