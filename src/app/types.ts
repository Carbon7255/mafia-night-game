import type { publicView, privateView } from "../../shared/engine";
export type Room = ReturnType<typeof publicView>;
export type Private = ReturnType<typeof privateView> & {
  recoveryRequests: Record<
    string,
    { uid: string; label: string; created: number }
  >;
};
export type Panel =
  | "menu"
  | "role"
  | "info"
  | "rules"
  | "profile"
  | "recovery"
  | "players"
  | "reports"
  | "vote-record"
  | null;
