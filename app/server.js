const express = require("express");
const os = require("os");
const path = require("path");

const app = express();
const PORT = 3000;

const serverId = process.env.SERVER_ID || os.hostname();

app.use(express.static(path.join(__dirname, "public")));

app.get("/api/server", (req, res) => {
  res.set("Cache-Control", "no-store");

  console.log(`[${serverId}] Request received`);

  res.json({
    serverId: serverId,
    hostname: os.hostname(),
    status: "healthy",
    timestamp: new Date().toISOString()
  });
});

app.get("/healthz", (req, res) => {
  res.status(200).json({
    status: "healthy",
    serverId: serverId
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`[${serverId}] Running on port ${PORT}`);
});