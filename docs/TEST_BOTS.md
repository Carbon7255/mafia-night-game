# Owner test bots

Sign in as the owner, create a room, and choose **Fill empty seats with bots** in the lobby. This fills the configured player count. Select **Start Game** as usual. **Remove test bots** frees those seats before the game starts, allowing real players to join.

Bots are labeled in the lobby and player list. They automatically acknowledge role reveal, confirm random legal night choices, and vote for random eligible players, including runoffs. They agree to early voting after the configured minimum discussion time. They do not use hidden role knowledge to choose targets or generate Night Signal whispers.

Normal game timers, roles, voting rules and victory conditions apply. Bot controls are available only to the authenticated owner hosting that room and are enforced on the server. Bots cannot be transferred through seat recovery and have no Firebase accounts or publicly accessible private role documents.

Keep the game open: bots act during normal authenticated game requests and heartbeats. There is no background scheduler, added hosting service, or paid infrastructure. Bots remain in the match after it starts; end the test match normally or use the existing end-game control.
