const {
  redis,
  body,
  adminOk,
  parseHash,
  normalizeNgPhone,
  buildAlertMessage,
  buildWhatsappUrl,
  dispatchExternalAlert,
} = require("./_shared");

function parseList(arr) {
  return (arr || []).map((s) => {
    try { return JSON.parse(s); } catch { return null; }
  }).filter(Boolean);
}

async function updateListItem(listKey, id, updater) {
  const raw = (await redis([["LRANGE", listKey, 0, 199]]))[0] || [];
  for (let i = 0; i < raw.length; i++) {
    let item = null;
    try { item = JSON.parse(raw[i]); } catch {}
    if (item && item.id === id) {
      const next = updater(item);
      if (!next) return { found: true, changed: false, item };
      await redis([["LSET", listKey, i, JSON.stringify(next)]]);
      return { found: true, changed: true, item: next };
    }
  }
  return { found: false, changed: false, item: null };
}

async function gatherAdminData() {
  const day = new Date().toISOString().slice(0, 10);
  const [wdRaw, resetRaw, rawAlert, uids, rawDeposits, rawWithdrawals, rawTodayG] = await redis([
    ["GET", "cfg:withdrawals"],
    ["GET", "cfg:reset"],
    ["GET", "cfg:alert"],
    ["SMEMBERS", "players"],
    ["LRANGE", "adm:deposits", 0, 99],
    ["LRANGE", "adm:withdrawals", 0, 99],
    ["HGETALL", "g:" + day],
  ]);

  const withdrawalsOn = wdRaw !== "0";
  const resetOn = resetRaw !== "0";
  let alertCfg = { phone: "", threshold: 500, enabled: true, lastSentAt: 0 };
  try {
    if (rawAlert) alertCfg = { ...alertCfg, ...JSON.parse(rawAlert) };
  } catch {}

  const playerIds = Array.isArray(uids) ? uids.slice(0, 500) : [];
  let users = [];
  if (playerIds.length) {
    const hashes = await redis(playerIds.map((id) => ["HGETALL", "u:" + id]));
    users = playerIds.map((uid, idx) => {
      const h = parseHash(hashes[idx]);
      const bal = h.bal !== undefined ? Number(h.bal) : null;
      const startBal = h.startBal !== undefined ? Number(h.startBal) : 10000;
      const deposited = h.deposited !== undefined ? Number(h.deposited) : 0;
      const withdrawn = h.withdrawn !== undefined ? Number(h.withdrawn) : 0;
      const net = bal === null ? 0 : Math.round((bal - startBal - deposited + withdrawn) * 100) / 100;
      return {
        uid,
        email: h.email || uid,
        name: h.name || "Player",
        created: h.created ? Number(h.created) : null,
        bal,
        deposited,
        withdrawn,
        net,
      };
    });
  }

  users.sort((a, b) => (b.created || 0) - (a.created || 0));

  const topWinners = users
    .filter((u) => u.bal !== null)
    .slice()
    .sort((a, b) => (b.net - a.net) || ((b.bal || 0) - (a.bal || 0)))
    .slice(0, 10);

  const todayH = parseHash(rawTodayG);
  let wag = 0, ret = 0;
  for (const k in todayH) {
    if (k.endsWith(":wagered")) wag += Number(todayH[k]) || 0;
    else if (k.endsWith(":returned")) ret += Number(todayH[k]) || 0;
  }
  const houseToday = wag - ret;
  const threshold = Math.max(10, Number(alertCfg.threshold) || 500);
  const topNet = topWinners.length ? topWinners[0].net : 0;
  const triggered = !!(alertCfg.enabled && (houseToday <= -threshold || topNet >= threshold * 2));
  const alertMessage = buildAlertMessage(houseToday <= 0 ? houseToday : -topNet, topWinners[0]);

  return {
    withdrawalsOn,
    resetOn,
    users,
    topWinners,
    deposits: parseList(rawDeposits),
    withdrawals: parseList(rawWithdrawals),
    alert: {
      phone: alertCfg.phone || "",
      threshold,
      enabled: !!alertCfg.enabled,
      lastSentAt: alertCfg.lastSentAt || 0,
      triggered,
      houseToday,
      message: alertMessage,
      whatsappUrl: buildWhatsappUrl(alertCfg.phone, alertMessage),
      smsConfigured: !!(process.env.TERMII_API_KEY || (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM) || process.env.ALERT_WEBHOOK_URL),
    },
  };
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!adminOk(req)) return res.status(401).send("Unauthorized");

  try {
    if (req.method === "GET") {
      const data = await gatherAdminData();
      return res.status(200).json(data);
    }

    if (req.method === "POST") {
      const b = body(req);

      if (typeof b.withdrawals === "boolean") {
        await redis([["SET", "cfg:withdrawals", b.withdrawals ? "1" : "0"]]);
        return res.status(200).json({ ok: true, withdrawalsOn: b.withdrawals });
      }

      if (b.clearStats) {
        const cmds = [["DEL", "cfg:alert:cd"]];
        for (let i = 0; i < 40; i++) {
          const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
          cmds.push(["DEL", "v:" + d], ["DEL", "g:" + d]);
        }
        await redis(cmds);
        return res.status(200).json({ ok: true });
      }

      if (typeof b.resetOn === "boolean") {
        const cmds = [["SET", "cfg:reset", b.resetOn ? "1" : "0"]];
        if (!b.resetOn) {
          const uids = (await redis([["SMEMBERS", "players"]]))[0] || [];
          if (uids.length) {
            const hashes = await redis(uids.map((id) => ["HGETALL", "u:" + id]));
            const now = String(Date.now());
            uids.forEach((uid, idx) => {
              const h = parseHash(hashes[idx]);
              if (Number(h.deposited || 0) <= 0) {
                cmds.push(["HSET", "u:" + uid, "bal", "0"]);
                cmds.push(["HSET", "u:" + uid, "startBal", "0"]);
                cmds.push(["HSET", "u:" + uid, "admBalAt", now]);
              }
            });
          }
        }
        await redis(cmds);
        return res.status(200).json({ ok: true, resetOn: b.resetOn });
      }

      if (b.depositAction && b.depositAction.id) {
        const { id, action } = b.depositAction;
        if (action !== "approve" && action !== "reject") return res.status(400).json({ error: "Bad action" });
        const status = action === "approve" ? "approved" : "rejected";
        const r = await updateListItem("adm:deposits", id, (item) => {
          if (item.status !== "pending") return null;
          return { ...item, status, credited: action === "approve" };
        });
        if (!r.found) return res.status(404).json({ error: "Deposit not found" });
        if (r.changed && r.item.uid) {
          const uKey = "u:" + r.item.uid;
          await updateListItem("tx:" + r.item.uid, id, (t) => ({ ...t, status, credited: action === "approve" }));
          if (action === "approve") {
            const rawBal = (await redis([["HGET", uKey, "bal"]]))[0];
            const curBal = rawBal !== null && rawBal !== undefined ? Number(rawBal) : 10000;
            const nextBal = Math.floor(curBal + Number(r.item.usd || 0));
            await redis([
              ["HSET", uKey, "bal", String(nextBal)],
              ["HSET", uKey, "admBalAt", String(Date.now())],
              ["HINCRBYFLOAT", uKey, "deposited", String(Number(r.item.usd || 0))],
            ]);
          }
        }
        return res.status(200).json({ ok: true, item: r.item });
      }

      if (b.withdrawAction && b.withdrawAction.id) {
        const { id, action } = b.withdrawAction;
        if (action !== "paid" && action !== "reject") return res.status(400).json({ error: "Bad action" });
        const status = action === "paid" ? "paid" : "rejected";
        const r = await updateListItem("adm:withdrawals", id, (item) => {
          if (item.status !== "pending") return null;
          return { ...item, status };
        });
        if (!r.found) return res.status(404).json({ error: "Withdrawal not found" });
        if (r.changed && r.item.uid) {
          const uKey = "u:" + r.item.uid;
          await updateListItem("tx:" + r.item.uid, id, (t) => ({ ...t, status }));
          if (action === "reject") {
            const rawBal = (await redis([["HGET", uKey, "bal"]]))[0];
            const curBal = rawBal !== null && rawBal !== undefined ? Number(rawBal) : 0;
            const nextBal = Math.floor(curBal + Number(r.item.usd || 0));
            await redis([
              ["HSET", uKey, "bal", String(nextBal)],
              ["HSET", uKey, "admBalAt", String(Date.now())],
              ["HINCRBYFLOAT", uKey, "withdrawn", String(-Number(r.item.usd || 0))],
            ]);
          }
        }
        return res.status(200).json({ ok: true, item: r.item });
      }

      if (b.alertPhone !== undefined || b.alertThreshold !== undefined || b.alertEnabled !== undefined) {
        const rawExisting = (await redis([["GET", "cfg:alert"]]))[0];
        let existing = { phone: "", threshold: 500, enabled: true, lastSentAt: 0 };
        try { if (rawExisting) existing = { ...existing, ...JSON.parse(rawExisting) }; } catch {}

        let phone = existing.phone;
        if (b.alertPhone !== undefined) {
          const trimmed = String(b.alertPhone || "").trim();
          if (!trimmed) {
            phone = "";
          } else {
            const norm = normalizeNgPhone(trimmed);
            if (!norm) {
              return res.status(400).json({ error: "Enter a valid Nigerian phone number (e.g. 08031234567 or +2348031234567)" });
            }
            phone = norm;
          }
        }
        const threshold = b.alertThreshold !== undefined ? Math.max(10, Math.round(Number(b.alertThreshold) || 500)) : existing.threshold;
        const enabled = b.alertEnabled !== undefined ? !!b.alertEnabled : existing.enabled;
        const next = { phone, threshold, enabled, lastSentAt: existing.lastSentAt || 0 };
        await redis([["SET", "cfg:alert", JSON.stringify(next)]]);
        return res.status(200).json({ ok: true, alert: next });
      }

      if (b.testAlert) {
        const data = await gatherAdminData();
        const phone = data.alert.phone;
        if (!phone) return res.status(400).json({ error: "Save a Nigerian phone number first." });
        const msg = "TEST ALERT: users are winning a lott! (House today: $" + Math.round(data.alert.houseToday).toLocaleString("en-US") + ")";
        const disp = await dispatchExternalAlert(phone, msg, { test: true, houseToday: data.alert.houseToday });
        return res.status(200).json({
          ok: true,
          phone,
          message: msg,
          whatsappUrl: buildWhatsappUrl(phone, msg),
          ...disp,
        });
      }

      return res.status(400).json({ error: "Unknown action" });
    }

    return res.status(405).send("Method not allowed");
  } catch (e) {
    console.error("admin:", e);
    return res.status(500).json({ error: "error" });
  }
};
