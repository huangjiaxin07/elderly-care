import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import { readdirSync, statSync, watch } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "mirror");
const PORT = Number(process.env.PORT || 4176);
const API = process.env.MIRROR_API || "https://wb.overpass.top";
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

const liveReloadClient = `<script data-mirror-dev>
(function () {
  window.__mirrorDev = true;
  if (!window.EventSource) return;
  var source = new EventSource("/__dev/events");
  source.addEventListener("reload", function () { window.location.reload(); });
})();
</script>`;

function injectLiveReload(html) {
  if (html.includes("data-mirror-dev")) return html;
  if (/<\/body>/i.test(html)) return html.replace(/<\/body>/i, `${liveReloadClient}\n</body>`);
  return html + liveReloadClient;
}

function treeSnapshot(dir = ROOT) {
  const parts = [];
  for (const name of readdirSync(dir)) {
    if (name.startsWith(".")) continue;
    const file = path.join(dir, name);
    let info;
    try { info = statSync(file); } catch { continue; }
    if (info.isDirectory()) parts.push(`${name}/${treeSnapshot(file)}`);
    else parts.push(`${name}:${info.mtimeMs}:${info.size}`);
  }
  return parts.sort().join("|");
}

const sseClients = new Set();
let reloadTimer = null;

function notifyReload() {
  for (const client of sseClients) {
    try { client.write("event: reload\ndata: changed\n\n"); } catch {}
  }
}

function scheduleReload() {
  clearTimeout(reloadTimer);
  reloadTimer = setTimeout(notifyReload, 120);
}

try {
  const watcher = watch(ROOT, { recursive: true }, (event, filename) => {
    if (!filename) return;
    const name = String(filename);
    if (/(^|[\\/])\./.test(name) || name.endsWith("~")) return;
    scheduleReload();
  });
  watcher.on("error", (error) => console.error("mirror watch error:", error.message));
} catch (error) {
  console.warn("recursive fs.watch unavailable, using polling:", error.message);
  let snapshot = treeSnapshot();
  setInterval(() => {
    const next = treeSnapshot();
    if (next !== snapshot) {
      snapshot = next;
      scheduleReload();
    }
  }, 700);
}

const server = http.createServer(async (req, res) => {
  const pathname = new URL(req.url, "http://localhost").pathname;

  if (pathname === "/__dev/events") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    res.write("retry: 500\n\n");
    res.write("event: hello\ndata: ready\n\n");
    sseClients.add(res);
    const heartbeat = setInterval(() => {
      try { res.write(": ping\n\n"); } catch {}
    }, 15000);
    req.on("close", () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
    return;
  }

  if (pathname.startsWith("/api/")) {
    try {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const headers = { ...req.headers };
      delete headers.host;
      delete headers["accept-encoding"];
      const body = ["GET", "HEAD"].includes(req.method || "GET") ? undefined : Buffer.concat(chunks);
      let upstream;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          upstream = await fetch(API + req.url, { method: req.method, headers, body, redirect: "manual" });
          break;
        } catch (error) {
          console.error("mirror API proxy fetch failed:", attempt + 1, req.method, req.url, error?.message || error);
          if (attempt === 2) throw error;
          await new Promise((resolve) => setTimeout(resolve, 500));
        }
      }
      const responseHeaders = {};
      upstream.headers.forEach((value, key) => { responseHeaders[key] = value; });
      delete responseHeaders["content-encoding"];
      res.writeHead(upstream.status, responseHeaders);
      if (upstream.body) {
        for await (const chunk of upstream.body) res.write(chunk);
      }
      res.end();
    } catch (error) {
      console.error("mirror API proxy error:", req.method, req.url, error?.stack || error);
      if (!res.headersSent) {
        res.writeHead(502, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("镜像 API 代理出错: " + error.message);
      } else {
        try { res.end(); } catch {}
      }
    }
    return;
  }

  try {
    let pathnameDecoded;
    try { pathnameDecoded = decodeURIComponent(pathname); } catch {
      res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("bad request");
      return;
    }
    if (pathnameDecoded.endsWith("/")) pathnameDecoded += "index.html";
    let file = path.join(ROOT, pathnameDecoded);
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) {
      res.writeHead(403);
      res.end("forbidden");
      return;
    }
    let info = await stat(file).catch(() => null);
    if ((!info || !info.isFile()) && !path.extname(pathnameDecoded)) {
      const alternate = file + ".html";
      const alternateInfo = await stat(alternate).catch(() => null);
      if (alternateInfo && alternateInfo.isFile()) {
        file = alternate;
        info = alternateInfo;
      }
    }
    if (!info || !info.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("not found: " + pathnameDecoded);
      return;
    }

    const extension = path.extname(file).toLowerCase();
    const content = await readFile(file);
    if (extension === ".html") {
      res.writeHead(200, {
        "Content-Type": MIME[extension],
        "Cache-Control": "no-store",
      });
      res.end(injectLiveReload(content.toString("utf8")));
      return;
    }
    res.writeHead(200, {
      "Content-Type": MIME[extension] || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    res.end(content);
  } catch (error) {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(String(error));
  }
});

server.on("error", (error) => {
  console.error("mirror dev server error:", error.message);
  process.exitCode = 1;
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`银龄无诈 · 本地镜像开发服务器（自动刷新）：http://127.0.0.1:${PORT}/`);
  console.log(`静态目录：${ROOT}`);
  console.log(`API 代理：${API}`);
});
