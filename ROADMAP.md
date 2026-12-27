# Pixel Goal — Project Brain & Roadmap

## Core Scope & Guardrails
- **Genre:** 2D recreation/upgrade of Retro Goal (High School -> College -> Pro career).
- **Platform:** Free GitHub Pages PWA (`billyjoe34.github.io/Pixel-goal/`), 100% offline, local saves (`localStorage`/IndexedDB + JSON export/import).
- **Performance:** No 3D/cinematic shaders (no normal/roughness maps, HDRI, subsurface scattering, volumetric fog, motion blur, or soft shadows). Use static/baked overlays, object pooling, draw call batching, tree shaking, and synthesized Web Audio.
- **Usage discipline:** Fresh ChatGPT threads, concise diffs, no browser/video/ZIP runs during MVP steps.

## Exact Retro Goal Flow & Controls
- **Screens:** Save slots (`DELETE` / `START NEW GAME`) -> Career Hub (table, fans, morale, condition, `OFFICE`, `TEAM`, `STORE`, `CONTINUE`) -> `STAR PLAYERS` & `MANAGER'S OFFICE` -> `NEXT GAME` (`CHANGE KITS`, `FORMATION`, `PLAY`) -> `KICK OFF` -> full-time summary -> save.
- **Attacking gestures:** Swipe = move; double swipe = dribble burst (`SPD`/`DRB` + stamina); tap = stop; drag back = aim/pass (dotted arc); separate shoot input.
- **Defending gestures:** Swipe = slide tackle (`TCK`/cards); tap = switch/contain.
- **HUD:** Compact top-left clock/score pill, spaced top-right radar, bottom-left stamina bar, stat cards (`SPD`, `DRB`, `TCK`, `TEC`) on transitions.

## Lighting & Audio Rules
- **Day:** Floodlights off by default, crisp contrast, no muddy haze.
- **Dusk / Night:** Mood shifts + goal light flicker on a separate layer (scorebug/clock never dim).
- **Time-of-day logic:** Night stays Night; Sunset/Dusk transitions slowly to Night; Morning/Day stays Day or shifts toward Dusk on late kickoffs.
- **Audio:** Single unlocked `AudioContext` + synthesized SFX + clear Silent Mode/mute note.

## High School Data & Career Vision
- State-split JSON packs (`/data/hs/*.json`) with `rating`, `prestige`, `momentum`, colors, and dynamic league/playoff schedules + custom school fallback.
- Midfield/board team branding, selectable celebrations, in-season recruiting (`OFFICE`), and FC-style close-up penalties/shootouts.
- Progressive disclosure so menus stay clean and players aren't overwhelmed.

## Future Ideas Backlog (75+)
- **Matchday & juice:** Home turf styles, net physics, crowd color blocks, sideline staff/benches, goal horns/chants, captain armband, MOTM card, stoppage-time tension, card/injury icons, shootouts, curved shots, GK rush-outs, offside alerts, wall jumps, crossbar clangs, own-goal arcs, mid-match weather shifts, tunnel walkouts, dummies, tired-legs wobble.
- **School & career:** Homecoming/Senior/Blackout nights, playoff bracket, stadium upgrades, matchup hype, retired numbers, 1-5 star ratings, early commit vs wait, 10s drills, showcases, alumni shoutouts, chemistry arrows, carousel offers, transfer portal, eligibility/GPA, coach trust, booster perks, combines, U17/U20 call-ups, Hall of Fame, save forks, season goals, press quotes.
- **Recruiting & culture:** Campus visits, Signing Day card, decommit drama, pipeline badges, mascots, band tempo, homecoming court, senior spotlight, bus-ride events, local newspaper clippings.
- **Customization & QoL:** Number fonts, socks/tape, keeper gloves, mowing patterns, goal-frame accents, colorblind rings, left-handed HUD, CRT toggle, photo mode, audio ducking, practice arena, daily seeds, scenario restarts, timeline markers, save-and-quit, QR/JSON backup, stat comparisons, rival streaks, retro eras, sim-to-playoffs.
- **Short-Height Landscape Fit (Zero Clipping):** Every screen must use compact spacing, safe-area padding (`env(safe-area-inset-*)`), and responsive height rules (`@media (orientation: landscape) and (max-height: 500px)`) so headers, primary CTAs, meters, and modals stay completely visible without vertical clipping.
- **Form/Card Compression:** In landscape, use horizontal/multi-column grids, tighter padding, single-line controls, and scrollable inner panels (`.scroll-box`, `.subpanel.active`, `.modal-card`) rather than tall stacked cards.
