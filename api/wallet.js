const { redis, body, fbUser, computeHouseTodayAndCheckAlert } = require("./_shared");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    const u = await fbUser(req);
    if (!u) return res.status(401).json({ error: "Sign in first" });
    const key = "u:" + u.uid;
    const baseCmds = [
      ["HSET", key, "email", u.email],
      ["HSET", key, "name", u.name],
      ["HSETNX", key, "created", String(u.created)],
      ["HSETNX", key, "startBal", "10000"],
      ["SADD", "players", u.uid],
    ];
    if (req.method === "POST") {
      const bal = Math.floor(Number(body(req).bal));
      if (!Number.isFinite(bal) || bal < 0 || bal > 1e8) return res.status(400).json({ error: "bad" });
      await redis([...baseCmds, ["HSET", key, "bal", String(bal)]]);
      if (bal > 10000) await computeHouseTodayAndCheckAlert();
      return res.status(200).json({ ok: true });
    }
    const resArr = await redis([...baseCmds, ["HGET", key, "bal"]]);
    const v = resArr[resArr.length - 1];
    res.status(200).json({ bal: v === null || v === undefined ? null : Number(v) });
  } catch (e) {
    console.error("wallet:", e);
    res.status(500).json({ error: "error" });
  }
};
