// Serve the actual Vercel build locally (Vite's default preview looks for
// dist/server/server.js, while this project emits a Vercel web handler).
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { resolve, sep, extname } from "node:path";
import { Readable } from "node:stream";
import handler from "../.vercel/output/functions/__server.func/index.mjs";

const host = "127.0.0.1";
const portArg = process.argv.indexOf("--port");
const port = Number(portArg >= 0 ? process.argv[portArg + 1] : process.env.PORT || 4175);
const staticRoot = resolve(".vercel/output/static");
const mime = {".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".json":"application/json",
  ".png":"image/png",".svg":"image/svg+xml",".ico":"image/x-icon",".woff2":"font/woff2",".webp":"image/webp"};
createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", "http://" + host + ":" + port);
    const candidate = resolve(staticRoot, "." + decodeURIComponent(url.pathname));
    if ((req.method === "GET" || req.method === "HEAD") && candidate.startsWith(staticRoot + sep)) {
      const file = await stat(candidate).catch(() => null);
      if (file?.isFile()) {
        res.writeHead(200, {"Content-Type":mime[extname(candidate)] || "application/octet-stream","Content-Length":file.size});
        if (req.method === "HEAD") return res.end();
        return createReadStream(candidate).pipe(res);
      }
    }
    const headers = new Headers();
    for (const [key,value] of Object.entries(req.headers)) {
      if (value !== undefined) headers.set(key, Array.isArray(value) ? value.join(", ") : value);
    }
    headers.set("x-forwarded-for", req.socket.remoteAddress || host);
    const request = new Request(url, {method:req.method,headers,
      ...(!["GET","HEAD"].includes(req.method) ? {body:Readable.toWeb(req),duplex:"half"} : {})});
    const response = await handler.fetch(request, {waitUntil: promise => promise.catch(console.error)});
    res.writeHead(response.status, Object.fromEntries(response.headers));
    if (req.method === "HEAD" || !response.body) return res.end();
    Readable.fromWeb(response.body).pipe(res);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.writeHead(500);
    res.end("Local preview failed");
  }
}).listen(port, host, () => console.log("Vercel build preview: http://" + host + ":" + port));
