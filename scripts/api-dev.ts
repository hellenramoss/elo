import { createServer } from "node:http";
import handler from "../api/state";
import type { VercelRequest, VercelResponse } from "@vercel/node";
// Development only. Production uses Vercel's native function runtime.
createServer(async (req, res) => {
  if (req.url !== "/api/state") {
    res.writeHead(404).end();
    return;
  }
  const response = res as VercelResponse;
  response.status = (code: number) => {
    res.statusCode = code;
    return response;
  };
  response.json = (value: unknown) => {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(value));
    return response;
  };
  try {
    const chunks: Buffer[] = [];
    let bytes = 0;
    for await (const chunk of req) {
      bytes += chunk.length;
      if (bytes > 1024 * 1024) {
        response.status(413).json({ error: "snapshot_too_large" });
        return;
      }
      chunks.push(chunk);
    }
    const request = req as VercelRequest;
    if (chunks.length)
      request.body = JSON.parse(Buffer.concat(chunks).toString());
    await handler(request, response);
  } catch {
    response.status(400).json({ error: "bad_request" });
  }
}).listen(3002, "127.0.0.1", () =>
  console.log("Elo API development server listening on 3002"),
);
