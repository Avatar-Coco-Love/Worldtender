# Co-op (D-048 to D-050)

## Owner picks (Confirmed)
- Up to **4 players** share one world. The host's save is the world; guests bring only themselves.
- You **share a short join code** with friends; they type it on the title screen to join.
- **Planned from M1, shipped after solo** (M8, right after the first full scenario). Solo play comes first.
- The join codes go through **one tiny free server** the owner sets up once. Claude writes it and the steps.
  The same server can take feedback and play stats (Q-012, still decided at M7).

## How it works (Proposed, Claude-led)
- **Host-authoritative:** the host's game runs the `sim`; guests send **commands** (move, gather, build) and receive
  state. So the `sim` must take every player action as a command from M1 on (it already does for dev tools, D-034).
- Players connect **directly to each other** (WebRTC, built into browsers: no new library). The server only swaps
  the connection details behind a join code, then steps aside. It holds no game data.
- Codes are short and readable (two words or a word and a number), expire when the host closes the world.
- If the host leaves, guests are told and return to the title; their personal pack is not lost (details: M8 Design PR).

## Rules for code before M8 (Confirmed by D-048)
- No hidden "the one player" assumptions in `sim`: players live in a list, even with one entry.
- Every change to the world goes through a sim command with a player id.
- Saves keep world state and per-player state apart.

## Open (Design PR at M8)
- Shared or split resources and restoration credit; how Pip and Wren talk to several players.
- What a guest keeps between sessions; kicking and host-only actions; phone performance with 4 players.
- Our own lobby and join flow: original design, not modelled on any other game (VISION.md).
