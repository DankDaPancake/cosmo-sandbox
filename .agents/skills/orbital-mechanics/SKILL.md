---
name: orbital-mechanics
description: Use when initialising two-body presets, deriving osculating elements, predicting trajectories or checking escape speeds.
---

# Relative orbits

Subtract the primary's state at the same epoch. Use SI, `μ = G*(M+m)`, separation `r > 0`, relative speed `v`, and `ε = v²/2 - μ/r`. For a transverse launch `v = f*sqrt(μ/r)`, eccentricity is `abs(f²-1)`.

| f | Expected orbit |
|---|---|
| 0.8 | `e = 0.36`, apoapsis at launch |
| 1 | `e = 0`, circular; no unique periapsis |
| 1.5 | `e = 1.25`, positive energy, escape |

For equal and opposite barycentric momenta, split both the relative position and velocity using `-m/(M+m)` for the primary and `M/(M+m)` for the secondary. Scaling just the secondary's barycentric velocity changes the centre-of-mass motion.

With radial motion use `h = rVec × vVec`, `eVec = (vVec × h)/μ - rVec/r` instead of the transverse shortcut. Near `ε = 0`, use a relative tolerance against `μ/r`; avoid drawing a closed ellipse. In an N-body system, label instantaneous two-body elements as approximations; predict on a copied state and invalidate on edits.
