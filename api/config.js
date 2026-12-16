const { redis, body, adminOk } = require("./_shared");
const MODES = ["normal", "low", "rare"];

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "POST") {
      if (!adminOk(req)) return res.status(401).send("Unauthorized");
      const b = body(req);
      const cmds = [];
      if (b.crash !== undefined) {
        if (!MODES.includes(b.crash)) return res.status(400).send("bad");
        cmds.push(["SET", "cfg:crash", b.crash]);
      }
      if (typeof b.reset === "boolean") {
        cmds.push(["SET", "cfg:reset", b.reset ? "1" : "0"]);
      }
      if (cmds.length) await redis(cmds);
      const [c, r] = await redis([["GET", "cfg:crash"], ["GET", "cfg:reset"]]);
      return res.status(200).json({ crash: MODES.includes(c) ? c : "normal", reset: r !== "0" });
    }
    const [v, r] = await redis([["GET", "cfg:crash"], ["GET", "cfg:reset"]]);
    res.status(200).json({ crash: MODES.includes(v) ? v : "normal", reset: r !== "0" });
  } catch (e) {
    console.error("config:", e);
    res.status(200).json({ crash: "normal", reset: true });
  }
};
