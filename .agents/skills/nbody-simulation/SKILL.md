---
name: nbody-simulation
description: Use when implementing Newtonian gravity, Leapfrog KDK, close approaches, or time warp in Cosmo Sandbox.
---

# N-body integration

Keep the physical state in SI and double precision. Visit each unordered pair once, using positions from the same instant. With `d = x[j] - x[i]`, add `G*m[j]*d/|d|³` to `a[i]` and subtract `G*m[i]*d/|d|³` from `a[j]`. Resolve overlap before dividing; pause with a clear reason until a collision model exists.

| KDK phase | Update for all bodies |
|---|---|
| Kick | `v += a(x) * h/2` |
| Drift | `x += v * h` |
| Kick | Recompute accelerations from all new positions; `v += a(newX) * h/2` |

Cache the last acceleration only until an edit, reset or collision. Never step one body through both kicks while another is still drifting.

Time warp schedules additional fixed steps. Example: if 20 steps are due and the budget allows 8, advance the clock by `8*h` and report the limited rate. A close pass requires checking the swept separation against physical radii and whether the encounter timescale is resolved. If unsafe, stop before committing the step and require a smaller fixed step or collision handling. Lowering the frame rate alone cannot repair an unresolved encounter.

Check the isolated pair with `simulation-validation` before adding other bodies. See [physics conventions](../../../docs/PHYSICS.md).
