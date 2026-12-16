const { redis, body, fbUser, parseHash, computeHouseTodayAndCheckAlert } = require("./_shared");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    const u = await fbUser(req);
    if (!u) return res.status(401).json({ error: "Sign in first" });
    const key = "u:" + u.uid;
    const resetRaw = (await redis([["GET", "cfg:reset"]]))[0];
    const resetOn = resetRaw !== "0";
    const defStart = resetOn ? "10000" : "0";

    const baseCmds = [
      ["HSET", key, "email", u.email],
      ["HSET", key, "name", u.name],
      ["HSETNX", key, "created", String(u.created)],
      ["HSETNX", key, "startBal", defStart],
      ["SADD", "players", u.uid],
    ];
    if (req.method === "POST") {
      const bal = Math.floor(Number(body(req).bal));
      if (!Number.isFinite(bal) || bal < 0 || bal > 1e8) return res.status(400).json({ error: "bad" });
      await redis([...baseCmds, ["HSET", key, "bal", String(bal)]]);
      if (bal > 10000) await computeHouseTodayAndCheckAlert();
      return res.status(200).json({ ok: true });
    }
    const resArr = await redis([...baseCmds, ["HGETALL", key]]);
    const h = parseHash(resArr[resArr.length - 1]);
    const deposited = Number(h.deposited || 0);
    const hasReal = deposited > 0;
    let bal = h.bal === null || h.bal === undefined ? null : Number(h.bal);
    if (!resetOn && !hasReal) {
      if (bal === null || Number(h.startBal || 10000) === 10000) {
        bal = 0;
        await redis([["HSET", key, "bal", "0"], ["HSET", key, "startBal", "0"]]);
      }
    }
    res.status(200).json({
      bal,
      resetOn,
      hasReal,
      admBalAt: Number(h.admBalAt || 0),
    });
  } catch (e) {
    console.error("wallet:", e);
    res.status(500).json({ error: "error" });
  }
};
