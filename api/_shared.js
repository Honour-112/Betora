const crypto = require("node:crypto");

const DB_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const DB_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const FB_KEY = process.env.FIREBASE_API_KEY || "AIzaSyDgVJGyAp8y6eTrhSDga0Esis53Ar-gSLQ";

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

function body(req) {
  let b = req.body;
  if (typeof b === "string") {
    try { b = JSON.parse(b); } catch { b = null; }
  }
  return b || {};
}

function adminOk(req) {
  const pw = Buffer.from(process.env.ADMIN_PASSWORD || "");
  const got = Buffer.from(String(req.headers["x-admin-key"] || ""));
  return pw.length > 0 && got.length === pw.length && crypto.timingSafeEqual(got, pw);
}

async function fbUser(req) {
  const a = String(req.headers.authorization || "");
  const t = a.startsWith("Bearer ") ? a.slice(7) : "";
  if (!t) return null;
  const r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + FB_KEY, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken: t }),
  });
  if (!r.ok) return null;
  const u = ((await r.json()).users || [])[0];
  if (!u || !u.localId) return null;
  return {
    uid: u.localId,
    email: u.email || "",
    name: u.displayName || (u.email ? u.email.split("@")[0] : "Player"),
    created: u.createdAt ? Number(u.createdAt) : Date.now(),
  };
}

function parseHash(h) {
  if (!h) return {};
  if (!Array.isArray(h)) return h;
  const o = {};
  for (let i = 0; i < h.length; i += 2) o[h[i]] = h[i + 1];
  return o;
}

function normalizeNgPhone(raw) {
  const s = String(raw || "").replace(/[\s\-()]/g, "");
  if (!s) return "";
  let out = s;
  if (/^0[789]\d{9}$/.test(s)) out = "+234" + s.slice(1);
  else if (/^[789]\d{9}$/.test(s)) out = "+234" + s;
  else if (/^234[789]\d{9}$/.test(s)) out = "+" + s;
  else if (/^\+234[789]\d{9}$/.test(s)) out = s;
  else return null;
  return out;
}

function buildAlertMessage(houseNet, topWinner) {
  const loss = Math.abs(Math.round(houseNet));
  let msg = "ALERT: users are winning a lott! House is down $" + loss.toLocaleString("en-US") + ".";
  if (topWinner && topWinner.net > 0) {
    msg += " Top winner: " + (topWinner.email || topWinner.name || "Player") + " (+$" + Math.round(topWinner.net).toLocaleString("en-US") + ").";
  }
  msg += " Open Betora Admin to pause withdrawals.";
  return msg;
}

function buildWhatsappUrl(phone, msg) {
  if (!phone) return "";
  return "https://wa.me/" + phone.replace(/^\+/, "") + "?text=" + encodeURIComponent(msg);
}

async function dispatchExternalAlert(phone, msg, meta) {
  const results = [];
  if (!phone) return { sent: false, provider: "none", detail: "No Nigerian phone number configured." };

  if (process.env.TERMII_API_KEY) {
    try {
      const r = await fetch("https://api.ng.termii.com/api/sms/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: phone.replace(/^\+/, ""),
          from: process.env.TERMII_SENDER_ID || "Betora",
          sms: msg,
          type: "plain",
          channel: "generic",
          api_key: process.env.TERMII_API_KEY,
        }),
      });
      results.push({ provider: "termii", ok: r.ok, status: r.status });
    } catch (e) {
      results.push({ provider: "termii", ok: false, error: e.message });
    }
  }

  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM) {
    try {
      const auth = Buffer.from(process.env.TWILIO_ACCOUNT_SID + ":" + process.env.TWILIO_AUTH_TOKEN).toString("base64");
      const form = new URLSearchParams({ To: phone, From: process.env.TWILIO_FROM, Body: msg });
      const r = await fetch("https://api.twilio.com/2010-04-01/Accounts/" + process.env.TWILIO_ACCOUNT_SID + "/Messages.json", {
        method: "POST",
        headers: { Authorization: "Basic " + auth, "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      });
      results.push({ provider: "twilio", ok: r.ok, status: r.status });
    } catch (e) {
      results.push({ provider: "twilio", ok: false, error: e.message });
    }
  }

  if (process.env.ALERT_WEBHOOK_URL) {
    try {
      const r = await fetch(process.env.ALERT_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, message: msg, ...meta }),
      });
      results.push({ provider: "webhook", ok: r.ok, status: r.status });
    } catch (e) {
      results.push({ provider: "webhook", ok: false, error: e.message });
    }
  }

  const anyOk = results.some((x) => x.ok);
  return {
    sent: anyOk,
    provider: results.length ? results.map((x) => x.provider).join(",") : "dashboard-only",
    results,
  };
}

async function computeHouseTodayAndCheckAlert() {
  try {
    const day = new Date().toISOString().slice(0, 10);
    const [rawAlert, rawG] = await redis([["GET", "cfg:alert"], ["HGETALL", "g:" + day]]);
    let cfg = null;
    try { cfg = rawAlert ? JSON.parse(rawAlert) : null; } catch { cfg = null; }
    if (!cfg || !cfg.enabled || !cfg.phone) return;
    const threshold = Math.max(10, Number(cfg.threshold) || 500);
    const h = parseHash(rawG);
    let wag = 0, ret = 0;
    for (const k in h) {
      if (k.endsWith(":wagered")) wag += Number(h[k]) || 0;
      else if (k.endsWith(":returned")) ret += Number(h[k]) || 0;
    }
    const houseNet = wag - ret;
    if (houseNet > -threshold) return;
    const cd = (await redis([["SET", "cfg:alert:cd", String(Date.now()), "EX", "900", "NX"]]))[0];
    if (cd !== "OK") return;
    const msg = buildAlertMessage(houseNet);
    await dispatchExternalAlert(cfg.phone, msg, { houseNet, threshold });
    cfg.lastSentAt = Date.now();
    await redis([["SET", "cfg:alert", JSON.stringify(cfg)]]);
  } catch (e) {
    console.error("alert check:", e);
  }
}

module.exports = {
  redis,
  body,
  adminOk,
  fbUser,
  parseHash,
  normalizeNgPhone,
  buildAlertMessage,
  buildWhatsappUrl,
  dispatchExternalAlert,
  computeHouseTodayAndCheckAlert,
};
