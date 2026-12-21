# AGENTS.md — typewriter

## What this is

A manual typewriter in the browser, driven by a physical simulation of its mechanism, built to teach how the machine works. Goal: type on it, and examine any part of a keystroke in see-through, exploded, sliced and slow-motion views, with a guided tour. Non-goals: copying a particular model; simulating paper or ribbon as bodies; typebar jams. Stack: TypeScript, Vite, three.js; the physics in `src/sim` has no browser dependency and runs under Node for tests.

Read at session start: `docs/learning/lessons.md`. The model is described in `docs/physics.md` (section map at its top).

<!-- FLEET-CANON:BEGIN sha=8b44e3e9b42d generated from ../fleet/FLEET.md by `npm run sync-canon` — do not edit inside this block; this repo's own rules go in docs/policies/local-rules.md -->
## Fleet constitution

Local rules cannot weaken `../fleet/FLEET.md`. [R13]

- Main agent owns delivery. Use subagents for independent work when they save main-thread tokens or improve speed or quality. Summarize bulky results. Keep small or tightly coupled tasks local. [R2, R3]
- `main` in primary checkout only. No side branches or linked worktrees. Check status first. Commit only your paths. Never revert or overwrite others' work. [R7]
- Push small coherent commits directly to `main`. Ask before force-pushing, history rewrites, deploying/publishing, major architecture/dependency/format/security changes, external actions or rule edits (propose in `../fleet/canon-candidates.md`). [R8, R14]
- Pass fast checks on intermediate commits. Pass full gates and inspect outgoing commits before push. Follow CI to completion. [R14, R15]
- Batch independent reads. Script routine work or lower effort. Back off after empty polls. At milestones trim stale context, keep evidence. [R5, R6]
- For substantial or high-risk changes, use independent review when available. Review the exact revision against the task's criteria; `../fleet/docs/skills/multi-cli-review.md` provides the review mechanics. [R10]
- Desktop only unless specified. Verify visuals headlessly at full resolution. Stop after 5 failed attempts per root cause. [R11, R16]
- Test or lint invariants and owner defects. Log owner defects in `docs/learning/defect-register.md`. Gitignore raw output. No binaries >512 KiB, files >1 MiB or `docs/devlog/`. Keep multi-session plans/reviews in `docs/work/`. [R9, R17, R23, R24]
- Node 24 baseline; plain words, one line per paragraph. Reviewers never hardcode CLI versions or model IDs; use the latest flagship model at highest thinking effort with fallback per `../fleet/docs/skills/multi-cli-review.md`. [R25, R28, R29]
<!-- FLEET-CANON:END -->

## Gates

- `npm run check`: type-checks `src` and `tests`, then runs the physics and architecture-hygiene tests (solver against closed forms; keystroke and typing behaviour; `src/sim` isolation from three.js and DOM globals).
- `npm run build`: type-check plus production build; must succeed before a commit that touches `src`.
- `scripts/smoke.sh` (needs the dev server on port 5179 and the Playwright CLI): real key events must appear as the same text on the page, at real-time speed, with no console errors. Run it after any change to `src/ui`, `src/view` or the typist.
- Visual or interactive changes: look at them in a foreground or headless browser at full resolution (see lessons: the in-app browser pane throttles when hidden). `scripts/walk-tour.sh` walks the tour with the Playwright CLI and saves a screenshot per step under `output/playwright/tour/`; it fails if a step does not finish or never reaches the moment its text describes.

## Invariants and boundaries

- The model shows the simulation and nothing else: a part's transform comes from its body; links and springs are drawn between their end points' live positions. No hand animation, in typing or in the tour.
- `src/sim` does not import three.js or touch the DOM.
- Geometry constants live in `src/sim/layout.ts` and are shared by physics and model; a number that positions a part is not repeated in the view.
- Nothing typed is dropped: input waits in the typist queue until the mechanism can take it.
- The machine refuses nothing. A key that must not act (the line lock) is stopped by a part with a body and a contact, never by a check where the finger is put down; `Typewriter.keyDown` only says no to a key that already has a finger on it.
- Ink comes only from a recorded type-on-platen contact (position from the state at peak force, darkness from that force and ribbon cover).
- A tour step replays the real simulation from the pristine snapshot; it must be repeatable from any other step.

## Conventions

- SI units throughout the simulation (metres, kilograms, seconds, newtons). Assembly coordinates: X right, Y up, Z toward the typist.
- A behaviour claimed in `docs/physics.md` or the tour text has a test or a measured number behind it; update both together.
