const { redis, body, fbUser, parseHash } = require("./_shared");

const COINS = ["BTC", "ETH", "SOL", "STABLE", "USDT", "USDC"];
const FEE = { BTC: 0.02, ETH: 0.015, SOL: 0.015, STABLE: 0.015, USDT: 0.015, USDC: 0.015 };

function parseList(arr) {
  return (arr || []).map((s) => {
    try { return JSON.parse(s); } catch { return null; }
  }).filter(Boolean);
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    const u = await fbUser(req);
    if (!u) return res.status(401).json({ error: "Sign in first" });
    const txKey = "tx:" + u.uid;
    const uKey = "u:" + u.uid;

    if (req.method === "GET") {
      const [wdRaw, rawTx] = await redis([["GET", "cfg:withdrawals"], ["LRANGE", txKey, 0, 49]]);
      const tx = parseList(rawTx);
      const hasWithdrawn = tx.some((t) => t.type === "withdraw");
      const withdrawals = wdRaw !== "0";
      return res.status(200).json({
        withdrawals,
        hasWithdrawn,
        minWithdraw: hasWithdrawn ? 20 : 50,
        tx,
      });
    }

    if (req.method === "POST") {
      const b = body(req);
      const type = b.type;
      const coin = String(b.coin || "").toUpperCase();
      const usd = Math.round(Number(b.usd) * 100) / 100;
      if (!COINS.includes(coin)) return res.status(400).json({ error: "Unsupported currency" });
      if (!Number.isFinite(usd) || usd <= 0 || usd > 1e7) return res.status(400).json({ error: "Invalid amount" });

      const baseCmds = [
        ["HSET", uKey, "email", u.email],
        ["HSET", uKey, "name", u.name],
        ["HSETNX", uKey, "created", String(u.created)],
        ["HSETNX", uKey, "startBal", "10000"],
        ["SADD", "players", u.uid],
      ];

      if (type === "deposit") {
        if (usd < 20) return res.status(400).json({ error: "Minimum deposit is $20.00" });
        const rec = {
          id: "d_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6),
          uid: u.uid,
          email: u.email,
          type: "deposit",
          coin,
          usd,
          status: "pending",
          credited: false,
          t: Date.now(),
        };
        const raw = JSON.stringify(rec);
        await redis([
          ...baseCmds,
          ["LPUSH", txKey, raw],
          ["LTRIM", txKey, 0, 199],
          ["LPUSH", "adm:deposits", raw],
          ["LTRIM", "adm:deposits", 0, 199],
        ]);
        return res.status(200).json({ ok: true, rec });
      }

      if (type === "withdraw") {
        const [wdRaw, rawTx, rawU] = await redis([
          ["GET", "cfg:withdrawals"],
          ["LRANGE", txKey, 0, 99],
          ["HGETALL", uKey],
        ]);
        if (wdRaw === "0") return res.status(403).json({ error: "Withdrawals are paused right now." });

        const tx = parseList(rawTx);
        const hasWithdrawn = tx.some((t) => t.type === "withdraw");
        const minWd = hasWithdrawn ? 20 : 50;
        const userHash = parseHash(rawU);
        const bal = userHash.bal !== undefined ? Number(userHash.bal) : 0;

        if (bal < minWd) {
          return res.status(400).json({
            error: "You need at least $" + minWd.toFixed(2) + " in your balance " + (hasWithdrawn ? "for subsequent withdrawals" : "for your first withdrawal"),
          });
        }
        if (usd < minWd) {
          return res.status(400).json({
            error: "Minimum withdrawal is $" + minWd.toFixed(2) + (hasWithdrawn ? " for subsequent withdrawals" : " for your first withdrawal"),
          });
        }
        if (bal < usd) return res.status(400).json({ error: "Not enough credits" });

        const addr = String(b.address || "").trim();
        if (addr.length < 10 || addr.length > 140) return res.status(400).json({ error: "Enter a valid address" });

        const fee = Math.round(usd * FEE[coin] * 100) / 100;
        const net = Math.round((usd - fee) * 100) / 100;
        const newBal = Math.max(0, Math.floor(bal - usd));
        const rec = {
          id: "w_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6),
          uid: u.uid,
          email: u.email,
          type: "withdraw",
          coin,
          usd,
          fee,
          net,
          addr,
          status: "pending",
          t: Date.now(),
        };
        const raw = JSON.stringify(rec);
        await redis([
          ...baseCmds,
          ["HSET", uKey, "bal", String(newBal)],
          ["HINCRBYFLOAT", uKey, "withdrawn", String(usd)],
          ["LPUSH", txKey, raw],
          ["LTRIM", txKey, 0, 199],
          ["LPUSH", "adm:withdrawals", raw],
          ["LTRIM", "adm:withdrawals", 0, 199],
        ]);
        return res.status(200).json({ ok: true, rec, bal: newBal });
      }

      return res.status(400).json({ error: "Invalid transaction type" });
    }

    return res.status(405).json({ error: "Method not allowed" });
  } catch (e) {
    console.error("tx:", e);
    return res.status(500).json({ error: "Server error" });
  }
};
