# Roles

The authoritative role registry, descriptions, recommended lineups and alignment/investigation functions are in `shared/model.ts`; role powers and validation are in `shared/engine.ts`. Classic collective killing is isolated in `shared/classic.ts`. Mode-specific descriptions appear in the rules UI.

| Role                     | True alignment | Detective appearance | Important resources                                                            |
| ------------------------ | -------------- | -------------------- | ------------------------------------------------------------------------------ |
| Godfather                | Mafia          | Town                 | Plus daytime bullet once; Classic no bullet ability                            |
| Regular Mafia            | Mafia          | Mafia                | Night target submission/collective vote                                        |
| Accountant               | Mafia          | Mafia                | Conceal one Godfather/regular Mafia visit per night                            |
| Hitman                   | Town           | Mafia                | One selected executed attack; permanently disabled on Godfather death/takeover |
| Detective                | Town           | Town                 | Private nightly investigation                                                  |
| Doctor                   | Town           | Town                 | Unlimited protection, no consecutive repeat                                    |
| Spy                      | Town           | Town                 | Private submitted-visit observation                                            |
| Mayor                    | Town           | Town                 | Vote weight two in both daytime rounds                                         |
| Journalist               | Town           | Town                 | One non-visiting report activation                                             |
| Judge                    | Town           | Town                 | One non-visiting cancellation activation                                       |
| Bodyguard                | Town           | Town                 | Configured vest inventory, one consumed per block                              |
| Civilian (internal Town) | Town           | Town                 | No night ability                                                               |

Classic exposes Godfather, regular Mafia, Detective, Doctor and Civilian only. Every other row is Plus-only. See GAME_RULES.md for full behavior and DECISIONS.md for custom-role uniqueness and protection precedence.
