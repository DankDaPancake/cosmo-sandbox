# Cosmo Sandbox

For any game-development task, load the `router` skill first and follow the skill it points to.
Use the installed subset under `.agents/skills`. If a suggested skill is absent, use the existing project tools. Keep changes within the requested phase.

Read [the design](docs/GAME_DESIGN.md) and [roadmap](docs/ROADMAP.md). Keep user-facing copy and project docs in Vietnamese. Use English identifiers with units. Check the installed versions in the npm lockfile.

| Work | Project skill | Companion |
|---|---|---|
| Gravity, time warp, encounters | `nbody-simulation` | `physics-tuning` |
| Initial states, escape, predictions | `orbital-mechanics` | `simulation-validation` |
| Floating origin, camera, picking | `astronomical-scale` | `camera-systems`, `threejs-scene-setup` |
| Planets, light, materials | `celestial-rendering` | `threejs-materials-lighting` |
| Regression and conservation | `simulation-validation` | `web-game-playtest` for controls |

Use `game-docs` for design maintenance, `game-ui-ux` for controls and `prototype-fast` for a disposable experiment. The [physics contract](docs/PHYSICS.md) takes precedence over generic engine examples. Do not apply damping to vacuum orbits or mutate physics through visual scaling.

Keep [layer boundaries](docs/TECHNICAL_DESIGN.md). Add a failing regression before code changes. Run `npm run check` and `npm run test:e2e` before delivery. Report limitations separately from test results.

The nine third-party guides are pinned in `skills-lock.json` ([license](.agents/LICENSE), [notice](.agents/NOTICE)). Preserve the five original guides when updating them. If a future phase changes the skill inventory, update `scripts/check-guides.mjs` too.
