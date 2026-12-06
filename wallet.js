import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
let auth = null;
try { auth = getAuth(); } catch (e) {}
if (auth) {
  const balEl = document.getElementById("bal");
  let ready = false, timer = null, lastSaved = null;
  const num = (s) => +String(s).replace(/[^\d]/g, "") || 0;
  async function api(method, body) {
    const t = await auth.currentUser.getIdToken();
    const r = await fetch("/api/wallet", { method, headers: { Authorization: "Bearer " + t, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }
  function save() {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      if (!ready || !auth.currentUser) return;
      const b = num(balEl.textContent);
      if (b === lastSaved) return;
      try { await api("POST", { bal: b }); lastSaved = b; } catch (e) {}
    }, 4000);
  }
  new MutationObserver(save).observe(balEl, { childList: true, characterData: true, subtree: true });
  onAuthStateChanged(auth, async (u) => {
    ready = false;
    window.betoraUser = u ? { token: () => u.getIdToken(), email: u.email, name: u.displayName } : null;
    window.dispatchEvent(new Event("betora-auth"));
    if (!u) { if (lastSaved !== null && window.betoraSetBal) window.betoraSetBal(10000); lastSaved = null; return; }
    try {
      const j = await api("GET");
      if (typeof j.bal === "number") { if (window.betoraSetBal) window.betoraSetBal(j.bal); lastSaved = j.bal; }
      else { const b = num(balEl.textContent); await api("POST", { bal: b }); lastSaved = b; }
    } catch (e) {}
    ready = true;
  });
}
