import { type Game, type Player, type Random } from "./model.js";
// Classic kill voting is deliberately separate from Mafia Plus killer selection.
export function classicNightTarget(g: Game, rand: Random): string | null {
  const killers = g.players.filter(
    (p) => p.alive && ["Godfather", "Mafia"].includes(p.role),
  );
  const totals: Record<string, number> = {};
  for (const p of killers) {
    const target = g.actions[p.id]?.target;
    if (target) totals[target] = (totals[target] ?? 0) + 1;
  }
  if (!Object.keys(totals).length) return null;
  const high = Math.max(...Object.values(totals));
  const tied = Object.keys(totals).filter((id) => totals[id] === high);
  const gf = killers.find((p) => p.role === "Godfather");
  const choice = gf ? g.actions[gf.id]?.target : null;
  return choice && tied.includes(choice) ? choice : tied[rand(tied.length)];
}
export const classicCanAct = (p: Player) =>
  ["Godfather", "Mafia", "Detective", "Doctor"].includes(p.role);
