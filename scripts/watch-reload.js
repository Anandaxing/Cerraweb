// scripts/watch-reload.js
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const watchDir = path.resolve(".");
const clients = new Set();

const server = http.createServer((req, res) => {
  if (req.url === "/reload") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "Access-Control-Allow-Origin": "*",
    });
    clients.add(res);
    console.log(`[reload] Client connected (total: ${clients.size})`);

    req.on("close", () => {
      clients.delete(res);
      console.log(`[reload] Client disconnected (total: ${clients.size})`);
    });
  } else {
    res.writeHead(404);
    res.end();
  }
});

let debounceTimer;
fs.watch(watchDir, { recursive: true }, (_event, filename) => {
  if (!filename) return;
  const normalized = filename.replaceAll("\\", "/");
  if (
    normalized === "scripts/watch-reload.js" ||
    normalized.startsWith("scripts/") ||
    normalized.startsWith(".git/") ||
    normalized.startsWith("node_modules/")
  ) {
    return;
  }

  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    console.log(`[reload] Sending reload to ${clients.size} client(s) after change in ${normalized}`);
    for (const client of clients) {
      client.write("data: reload\n\n");
    }
  }, 150);
});

server.listen(35729, () => {
  console.log("Extension auto-reload server listening on http://localhost:35729");
});