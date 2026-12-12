# Owner ideas, 2026-12-12 (from a chat; file these in Audit 10)

1. **Breath underwater and in caves** (owner said yes: record as **Proposed**, Mechanics = Shared).
   - Scenario 1 surface is breathable (fits VISION: S1 is not an airless/oxygen-meter world).
   - A breath bar shows only underwater or in sealed / bad-air caves. About 20–30 s without gear.
     Tanks and suit upgrades extend it; Pip warns when low. Running out = pushed to the surface
     with a penalty, not death (short sessions never punished).
   - Fits the Stage 5 caves and pressure gear in `scenarios/s1-drained-ocean.md`.
   - Shared system: on a later world with no breathable air, the same bar is always on.
   - Options not taken (yet): bad-air pockets on dry land too; swimming with no breath limit.
   - Goes in `IDEAS.md` (section on the player/survival) and `s1-drained-ocean.md`.

2. **Rocket travel between planets** (owner: "likely a much later add"). Record in `IDEAS.md` as **later**,
   and point to it from `scenarios/future.md`.
   - Build a rocket, travel between worlds; some planets can be extensively terraformed.
   - You must stock up and bring the right gear before going back and forth.
   - Open questions for a future Design PR: are scenarios separate saves or one linked universe;
     what carries over between worlds (gear, resources, Pip).

3. Housekeeping: `package-lock.json` still says `"version": "0.1.7"`; every `npm install` deletes the line.
   Fix in Audit 10.
