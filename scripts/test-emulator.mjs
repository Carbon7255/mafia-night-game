import { spawn } from "node:child_process";
import { once } from "node:events";
const env = {
  ...process.env,
  FIREBASE_PROJECT_ID: "demo-mafia-night",
  GCLOUD_PROJECT: "demo-mafia-night",
  FIRESTORE_EMULATOR_HOST: "127.0.0.1:8085",
  FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
};
const api = spawn(process.execPath, ["--import", "tsx", "scripts/dev-api.ts"], {
  env,
  stdio: "inherit",
});
try {
  let ready = false;
  for (let i = 0; i < 100; i++) {
    try {
      const r = await fetch("http://127.0.0.1:3001/api/game");
      if (r.status === 405) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  if (!ready) throw Error("Local API failed to start.");
  const test = spawn(
    process.execPath,
    [
      "node_modules/vitest/vitest.mjs",
      "run",
      "--config",
      "vitest.emulator.config.ts",
    ],
    { env, stdio: "inherit" },
  );
  const [code] = await once(test, "exit");
  process.exitCode = code ?? 1;
} finally {
  api.kill();
}
