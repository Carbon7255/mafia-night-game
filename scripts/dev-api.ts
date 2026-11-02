import { createServer } from "node:http";
import handler from "../api/game.js";
if (process.env.VERCEL)
  throw new Error("Do not run the local API server on Vercel.");
process.env.FIREBASE_PROJECT_ID = "demo-mafia-night";
process.env.GCLOUD_PROJECT = "demo-mafia-night";
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
createServer((req, res) => {
  if (req.url?.split("?")[0] !== "/api/game") {
    res.writeHead(404);
    res.end();
    return;
  }
  void handler(req, res);
}).listen(3001, "127.0.0.1", () =>
  console.log(
    "Local game API ready on http://127.0.0.1:3001 (demo emulators only).",
  ),
);
