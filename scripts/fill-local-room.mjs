// Test helper: talks ONLY to localhost emulator demo project; never production.
const code = process.argv[2];
if (!/^[A-Z2-9]{6}$/.test(code || ""))
  throw Error("Usage: node scripts/fill-local-room.mjs ABC234");
for (let i = 1; i <= 7; i++) {
  const a = await fetch(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ returnSecureToken: true }),
    },
  );
  const auth = await a.json();
  const r = await fetch("http://127.0.0.1:3001/api/game", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${auth.idToken}`,
    },
    body: JSON.stringify({
      op: "join",
      code,
      name: `Test Guest ${i}`,
      requestId: crypto.randomUUID(),
    }),
  });
  const result = await r.json();
  if (result.error) throw Error(result.error.message);
}
console.log(
  "Seven independent test identities joined the local room. They are inactive; use this for lobby/reconnection UI QA only.",
);
