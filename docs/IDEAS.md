# Ideas catalog

Everything that could be in Worldtender beyond what `SCOPE.md` already holds, so the whole scope is visible before
code. Each idea has a tag: **v1?** (Claude recommends it for v1), **later**, or **maybe**. Owner's rule (D-035): **no idea is
lost**; v1? tags are the working plan, each confirmed when its milestone starts. Names and story stay the owner's; ideas here only
describe what a thing *does*. Reins: mechanics are Shared; feel, wording and tools are Claude's.

## 1. The first ten minutes
- **v1?** No text-wall tutorial: the first goals teach (walk, gather, build a shelter, repair the drone).
- **v1?** Contextual hints the first time something appears (first storm, first flood warning), from the drone.
- **v1?** A **session-end card** when you pause or leave: what you gained this session (pillar: short sessions).
- **v1?** Return re-anchor line when you come back (already Proposed in `survival.md`).

## 2. Goals and progression
- **v1?** Up to three short goals at a time on the Goals panel, always one reachable in a single session.
- **v1?** A stage checklist (the gate thresholds plus a few side tasks: explore a site, tend a creature).
- **later** Achievements / feats, shown only in a quiet list (no pop-up spam).
- **v1?** Upgrade tiers for machines (Mk II, Mk III) as the research station's job (D-046).

## 3. Seeing the world change (pillar 1)
- **v1?** **Flood forecast** in build mode: tiles that will flood in the next steps are shaded, so planning is visible.
- **v1?** **Before / after**: at rest spots or in photo mode, a slider shows that view as it was on landing.
- **v1?** **Restoration time-lapse** at each stage change and the ending: the map replayed from dry to now (recorded
  water level and buildings per step; cheap to store).
- **later** The map screen shows old coastlines as faint lines, like tree rings.
- **maybe** A small daily tide (water breathes up and down with day/night). Would change flooding rules: Open.

## 4. Base and machines
- **v1?** Production flows into storage automatically; no hauling chores.
- **v1?** Copy a building (tap, "build another") and a ghost preview showing power links before you place.
- **v1?** Machine status at a glance: icons for working / no power / offline / flooded, never colour alone.
- **later** Decorative pieces (lights, paths, planters) that raise nothing but make the base yours.
- **v1?** Pip's two modes (D-051): following = scout, attached = suit boost. When the attach tech unlocks and the
  exact boosts are open (Design PR before M4).
- **later** Small helper drones that carry between storage rooms (late-game automation).
- **maybe** Base layout templates (save a layout, place it again after relocation).

## 5. Exploration
- **v1?** Map pins and a waypoint line to a pin; salvage sites and the dropped pack marked automatically.
- **v1?** Fast travel between powered beacons (short, costs a little suit charge). Keeps sessions short.
- **later** Weather-only places (a path only safe in fog, a pool only after rain).
- **maybe** A scanner pulse that reveals nearby resources for a while.

## 6. Life and ecology
- **v1?** Species need conditions (water depth, current, nearby food) shown in the journal, so tending is planning.
- **later** Simple food chains: plants feed grazers feed bigger creatures; Life grows faster with a full chain.
- **later** Creature behaviours worth watching (migrations along currents, night glow, nesting).
- **maybe** Hostile creatures calm down permanently when their zone is restored enough (restoration as defense).

## 7. Weather, sky and time
- **v1?** Wind that turbines and dust both feel; the sky colour shifts as the world heals.
- **later** Weather that stacks with night (foggy night) once both are tuned (Open in `weather-events.md`).
- **maybe** Seasons in later scenarios only.

## 8. Comfort and difficulty
- **v1?** Two modes: **Calm** (hostile life can't hurt you or knock machines offline) and **Standard**.
- **v1?** Pause anywhere; game speed in settings (already Confirmed in accessibility).
- **later** A **creative mode** after the ending: everything unlocked, no survival (mostly free from dev tools).

## 9. Feel (juice)
- **v1?** Haptics on Android (`navigator.vibrate`): gather, build, flood warning. Off with reduced motion.
- **v1?** The water rise as a moment: slow animation, a sound swell, the drone's line, the camera pulls back.
- **v1?** **Adaptive music**: layers join as Life grows, so the world *sounds* more alive too.
- **later** Footstep and wading sounds per biome; creature calls from the sound board.

## 10. Phone + PC together
- **v1?** Move a save between phone and PC: export/import a file or a copy-paste text code (no server needed).
- **later** A QR code of the save code for phone-to-PC (drawn in code).
- **maybe** Cloud save. Needs a server or account system; Open, against "no personal data".

## 11. Sharing and players
- **v1?** Photo mode "postcard": the picture plus a small stamp (day count, Water %), shareable.
- **v1?** In-game feedback button. **Open: where do feedback and telemetry go?** GitHub Pages is static, so it
  needs an endpoint (Q-012).
- **later** A public "what's new" screen from `CHANGELOG.md`.
- **later** Learn steps beyond M5: a small group of repeat players.

## 12. Accessibility and language
- **v1?** All text in data files (ready for translation); subtitles are free since all lines are text.
- **v1?** High-contrast option; left/right-handed layout (already Proposed).
- **later** Translations (one language first, owner picks).
- **later** Screen-reader labels on menus.

## 13. Tech and safety nets
- **v1?** "New version ready: reload" prompt from the service worker; never reload mid-session by itself.
- **v1?** Autosave when the page is hidden, plus three save slots.
- **v1?** An error catcher that keeps the game running where it can and offers "copy bug report".
- **v1?** Visual check: screenshots of key screens at 390×844 compared PR to PR (Playwright).
- **later** Store builds (Q-006).

## 14. Content tools (Claude's, beyond `systems/devtools.md`)
- **v1?** Map source format plus a tool script that builds the map JSON (TECH: decided in M2).
- **later** An in-browser map editor (paint height, biome, nodes; export JSON) on its own tools page.
- **later** A balance sheet: tool script that prints each stage's costs and time estimates from data.

## 15. Player, survival and travel (owner ideas, 2026-12-12)
- **v1?** **Breath** (Proposed; owner said yes). Scenario 1's surface air is breathable. A breath bar shows only
  underwater or in sealed / bad-air caves: about 20–30 s without gear; tanks and suit upgrades extend it; Pip
  warns when low. Running out pushes you to the surface with a penalty, not death. Shared system: a later world
  with no breathable air keeps the bar always on. Not taken (yet): bad-air pockets on dry land; swimming with no
  breath limit. Fits Stage 5 caves and pressure gear (`scenarios/s1-drained-ocean.md`).
- **later** **Rocket travel between worlds** (owner: "likely a much later add"). Build a rocket and travel between
  planets, some of them extensively terraformable; stock up and bring the right gear before each trip. Open for a
  future Design PR: separate saves per scenario or one linked universe; what carries over (gear, resources, Pip).

## Roadmap gaps found while writing this
- **Sound** has no roadmap step yet: proposed M4 (first effects) and M6 (ambience, adaptive music).
- **Title screen, menus and settings** only appear in M5.4: proposed a bare title screen in M1 (shows `VERSION`).
- **Onboarding / first goals**: proposed with M5's Stage 1 content.
