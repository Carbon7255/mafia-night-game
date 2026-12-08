import {
  VenetianMask,
  Search,
  BriefcaseMedical,
  Binoculars,
  Crown,
  Feather,
  Gavel,
  Shield,
  ScanSearch,
  KeyRound,
  Scale,
  MessagesSquare,
  Radio,
  Users,
} from "lucide-react";
import type { Role } from "../../shared/model";

export const roleCaptions: Partial<Record<Role, string>> = {
  Godfather: "Appear Town. Join the night attack.",
  Mafia: "Choose one night kill together.",
  Detective: "Check a player's apparent team.",
  Doctor: "Protect against the night attack.",
  Spy: "Watch a player's night visits.",
  Mayor: "Your daytime vote counts twice.",
  Journalist: "Three names. One Godfather.",
  Judge: "Cancel one day's final vote-out.",
  Bodyguard: "One automatic personal vest.",
  Analyst: "Inspect a prior vote-out at night.",
  Heir: "Inherit a fallen Town role.",
  Lawyer: "Save one client from a vote-out.",
  Interrogator: "Compare two apparent teams.",
  Informant: "Count the living Mafia.",
  Town: "Discuss, deduce and vote.",
};

export function RoleGlyph({ role }: { role: Role }) {
  const Icon =
    (
      {
        Godfather: VenetianMask,
        Mafia: VenetianMask,
        Detective: Search,
        Doctor: BriefcaseMedical,
        Spy: Binoculars,
        Mayor: Crown,
        Journalist: Feather,
        Judge: Gavel,
        Bodyguard: Shield,
        Analyst: ScanSearch,
        Heir: KeyRound,
        Lawyer: Scale,
        Interrogator: MessagesSquare,
        Informant: Radio,
        Town: Users,
      } as Partial<Record<Role, typeof Users>>
    )[role] ?? Users;
  return (
    <span
      className={`role-glyph glyph-${role.toLowerCase()}`}
      aria-hidden="true"
    >
      <Icon />
    </span>
  );
}
