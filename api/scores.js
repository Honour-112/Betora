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
const TOP = new Set([39,140,135,78,61,2,3,848,1,4,6,9,5,15,10,88,94,45,48,143,137,81,66,307,253,332,29,32,36]);
const FAMOUS = /real madrid|^(fc )?barcelona$|atl[eé]tico madrid|manchester (united|city)|liverpool|arsenal|chelsea|tottenham|bayern|dortmund|paris s|juventus|^(fc )?inter(nazionale| milan)?$|^(ac )?milan$|napoli|^(as )?roma$|ajax|benfica|sporting cp|^(fc )?porto$|al nassr|al hilal|inter miami|newcastle|aston villa|leverkusen|real sociedad|sevilla|celtic|^(nigeria|brazil|argentina|france|england|spain|germany|portugal|italy|netherlands|morocco|senegal|ghana|egypt|ivory coast|cameroon|belgium|croatia|usa)$/i;

module.exports = async (req, res) => {
  const send = (o, s = 200) => { res.setHeader("Cache-Control", s === 200 ? "public, max-age=30" : "no-store"); res.status(s).json(o); };
  const key = process.env.APIFOOTBALL_KEY;
  if (!key) return send({ error: "Livescores are not set up yet." }, 503);

  // Seconds to keep one shared copy. Free API plan (100 calls/day): 1200. Paid plan: set SCORES_TTL to 60.
  const ttl = Math.max(30, +process.env.SCORES_TTL || 1200) * 1000;
  const date = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });

  let c = null;
  try { const v = (await redis([["GET", "scores"]]))[0]; if (v) c = JSON.parse(v); } catch {}
  if (c && c.date === date && Date.now() - c.at < ttl) return send(c);

  try {
    const r = await fetch("https://v3.football.api-sports.io/fixtures?date=" + date + "&timezone=Africa/Lagos", { headers: { "x-apisports-key": key } });
    const j = await r.json();
    const errs = Array.isArray(j.errors) ? j.errors : Object.values(j.errors || {});
    if (!r.ok || errs.length) throw new Error(String(errs[0] || "Provider error"));
    const m = (j.response || []).map((f) => ({
      id: f.fixture.id, t: f.fixture.timestamp, s: f.fixture.status.short, e: f.fixture.status.elapsed,
      l: f.league.name, c: f.league.country, h: f.teams.home.name, a: f.teams.away.name,
      x: f.goals.home, y: f.goals.away,
      f: TOP.has(f.league.id) || FAMOUS.test(f.teams.home.name) || FAMOUS.test(f.teams.away.name) ? 1 : 0,
    }));
    c = { at: Date.now(), date, m };
    try { await redis([["SET", "scores", JSON.stringify(c), "EX", 86400]]); } catch {}
    return send(c);
  } catch (e) {
    console.error("scores:", e);
    if (c && c.date === date) return send({ ...c, stale: true });
    return send({ error: "Scores are unavailable right now. " + (e.message || "") }, 502);
  }
};
