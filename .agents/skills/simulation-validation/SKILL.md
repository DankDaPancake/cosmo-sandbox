---
name: simulation-validation
description: Use when testing orbital accuracy, energy drift, conservation, frame-rate independence or time-warp regressions.
---

# Reproducible gravity checks

Use isolated, deterministic SI fixtures; report masses, initial state, step, number of ticks and the maximum error. Compute reference values independently of the integrator.

| Scenario | Required evidence |
|---|---|
| Barycentric Sun–Earth circular pair, 1 AU | `T = 2π sqrt(r³ / (G*(M+m)))`, `h = T/1024`, 100 periods = 102400 KDK steps |
| Energy | Sample each completed step; `max(abs(E(t)-E0)/abs(E0)) < 1e-4` |
| Momentum | Scale the residual norm by the sum of initial momentum magnitudes, never by the zero net momentum |
| Scheduling | Replay the same ticks and commands at 30, 60 and 144 FPS; compare physical snapshots at equal tick counts |

Evaluate `E` as total kinetic energy plus `-G*m_i*m_j/r_ij` once per unordered pair. Example: a peak relative error of `0.0002` halfway through the run fails even when the last sample returns to baseline. Reject non-finite samples. Use an absolute energy scale for near-parabolic orbits.

Verify convergence with half the step at the same physical time. Split the test at manual edits. For a perfectly inelastic merger, check mass and momentum; kinetic energy can decrease. A screenshot cannot establish conservation.
