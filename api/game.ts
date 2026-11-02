import type { IncomingMessage, ServerResponse } from "node:http";
import { adminServices } from "../server/admin.js";
import { executeCommand } from "../server/game.js";
import { GameError } from "../server/errors.js";
type ApiRequest = IncomingMessage & { body?: unknown };
export default async function handler(req: ApiRequest, res: ServerResponse) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.writeHead(405, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: { message: "Use POST." } }));
    return;
  }
  let status = 400;
  try {
    const authorization = req.headers.authorization;
    if (!authorization?.startsWith("Bearer "))
      throw new GameError("unauthenticated", "Sign in before playing.");
    const { auth, db } = adminServices();
    let uid: string;
    try {
      uid = (await auth.verifyIdToken(authorization.slice(7))).uid;
    } catch {
      throw new GameError(
        "unauthenticated",
        "Your sign-in expired. Reconnect and try again.",
      );
    }
    let body = req.body;
    if (body === undefined) {
      let raw = "";
      for await (const chunk of req) {
        raw += chunk.toString();
        if (Buffer.byteLength(raw) > 16384)
          throw new GameError("invalid-argument", "Request too large.");
      }
      body = JSON.parse(raw);
    }
    if (typeof body === "string") body = JSON.parse(body);
    if (
      !body ||
      typeof body !== "object" ||
      Buffer.byteLength(JSON.stringify(body)) > 16384
    )
      throw new GameError("invalid-argument", "Invalid request.");
    const result = await executeCommand(db, uid, body);
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ result }));
    return;
  } catch (error) {
    let message =
      "The game server could not complete this request. Please try again.";
    if (error instanceof GameError) {
      status =
        error.code === "unauthenticated"
          ? 401
          : error.code === "permission-denied"
            ? 403
            : 400;
      message = error.message;
    } else if (
      error instanceof Error &&
      error.message.startsWith("Add the private")
    ) {
      status = 503;
      message =
        "The host needs to finish the private Firebase setup in Vercel.";
    } else if (error instanceof SyntaxError) {
      message = "Invalid request.";
    } else {
      status = 503;
      console.error("Game request failed", {
        name: error instanceof Error ? error.name : "unknown",
      });
    }
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: { message } }));
  }
}
