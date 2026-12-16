import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
let auth = null;
try { auth = getAuth(); } catch (e) {}
if (auth) {
  const balEl = document.getElementById("bal");
  let ready = false, timer = null, lastSaved = null, lastAdmAt = 0;
  const num = (s) => +String(s).replace(/[^\d]/g, "") || 0;
  async function api(method, body, keepalive = false) {
    const t = await auth.currentUser.getIdToken();
    const r = await fetch("/api/wallet", {
      method,
      headers: { Authorization: "Bearer " + t, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      keepalive,
    });
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }
  async function flushNow(keepalive = false) {
    clearTimeout(timer);
    if (!ready || !auth.currentUser) return;
    const b = num(balEl.textContent);
    if (b === lastSaved) return;
    try { await api("POST", { bal: b }, keepalive); lastSaved = b; } catch (e) {}
  }
  async function pullServer() {
    if (!ready || !auth.currentUser) return;
    try {
      const j = await api("GET");
      try {
        if (j.hasReal) localStorage.setItem("betora_has_real", "1");
        else localStorage.removeItem("betora_has_real");
      } catch (e) {}
      if (typeof j.bal === "number") {
        const admChanged = (j.admBalAt || 0) > lastAdmAt;
        const resetZero = j.resetOn === false && !j.hasReal && j.bal === 0 && lastSaved !== 0;
        if (admChanged || resetZero) {
          lastAdmAt = j.admBalAt || Date.now();
          if (window.betoraSetBal) window.betoraSetBal(j.bal);
          lastSaved = j.bal;
        }
      }
    } catch (e) {}
  }
  function save() {
    clearTimeout(timer);
    timer = setTimeout(() => flushNow(false), 1000);
  }
  window.betoraFlushWallet = () => flushNow(false);
  addEventListener("pagehide", () => flushNow(true));
  addEventListener("focus", pullServer);
  window.addEventListener("betora-cfg", pullServer);
  document.addEventListener("visibilitychange", () => { if (document.hidden) flushNow(true); else pullServer(); });
  setInterval(pullServer, 8000);
  new MutationObserver(save).observe(balEl, { childList: true, characterData: true, subtree: true });
  onAuthStateChanged(auth, async (u) => {
    ready = false;
    lastAdmAt = 0;
    window.betoraUser = u ? { token: () => u.getIdToken(), email: u.email, name: u.displayName } : null;
    window.dispatchEvent(new Event("betora-auth"));
    if (!u) {
      const def = window.betoraCfg && window.betoraCfg.reset === false ? 0 : 10000;
      if (lastSaved !== null && window.betoraSetBal) window.betoraSetBal(def);
      lastSaved = null;
      return;
    }
    try {
      const j = await api("GET");
      lastAdmAt = j.admBalAt || 0;
      try {
        if (j.hasReal) localStorage.setItem("betora_has_real", "1");
        else localStorage.removeItem("betora_has_real");
      } catch (e) {}
      if (typeof j.bal === "number") { if (window.betoraSetBal) window.betoraSetBal(j.bal); lastSaved = j.bal; }
      else {
        const b = j.resetOn === false ? 0 : num(balEl.textContent);
        if (window.betoraSetBal && b !== num(balEl.textContent)) window.betoraSetBal(b);
        await api("POST", { bal: b });
        lastSaved = b;
      }
    } catch (e) {}
    ready = true;
  });
}
